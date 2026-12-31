package vn.homestore.api.catalog.media.application;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import vn.homestore.api.common.error.InvalidRequestException;

import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageReadParam;
import javax.imageio.ImageReader;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageInputStream;
import javax.imageio.stream.ImageOutputStream;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Iterator;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Keeps product photos as files on disk. The uploaded bytes are never stored: the picture is decoded and written again
 * as WebP, which drops anything hidden in the file, including the place where the photo was taken.
 *
 * <p>The largest size is also kept as JPEG, for places that may not read WebP: Facebook previews and the bank app that
 * opens a saved QR code. Pictures stored before WebP exist only as JPEG; their WebP files are made on the first visit.
 *
 * <p>EXIF rotation is not applied here. The admin page straightens the photo in the browser before sending it.
 */
@Component
public class ImageStorage {

    /** Longest side of each stored size. The first one is the size saved in the database. */
    static final List<Integer> SIZES = List.of(1200, 600, 200);

    private static final String URL_PREFIX = "/media/";
    private static final Pattern FILE_NAME = Pattern.compile("([0-9a-f]{32}-(?:1200|600|200))\\.(webp|jpg)");
    private static final Set<String> READABLE_FORMATS = Set.of("jpeg", "png");
    private static final long MAX_PIXELS = 60_000_000;
    private static final String WEBP = ".webp";
    private static final String JPEG = ".jpg";
    private static final float WEBP_QUALITY = 0.80f;
    private static final float JPEG_QUALITY = 0.82f;

    private final Path directory;

    public ImageStorage(@Value("${homestore.media.directory}") String directory) {
        this.directory = Path.of(directory).toAbsolutePath().normalize();
    }

    /** @return the address of the largest size; swap the number before ".webp" to get a smaller one */
    public String save(byte[] upload) {
        BufferedImage picture = read(upload, MAX_PIXELS);
        String key = UUID.randomUUID().toString().replace("-", "");
        try {
            Files.createDirectories(directory);
            for (int size : SIZES) {
                picture = shrink(picture, size);
                if (size == SIZES.get(0)) {
                    write(picture, directory.resolve(key + "-" + size + JPEG));
                }
                write(picture, directory.resolve(key + "-" + size + WEBP));
            }
        } catch (IOException ex) {
            throw new UncheckedIOException("Could not store the picture", ex);
        }
        return URL_PREFIX + key + "-" + SIZES.get(0) + WEBP;
    }

    public Optional<Path> find(String fileName) {
        Matcher name = FILE_NAME.matcher(fileName);
        if (!name.matches()) {
            return Optional.empty();
        }
        Path file = directory.resolve(fileName);
        if (!Files.isRegularFile(file) && fileName.endsWith(WEBP)) {
            convert(directory.resolve(name.group(1) + JPEG), file);
        }
        return Optional.of(file).filter(Files::isRegularFile);
    }

    /** Two visitors may ask for the same picture at once, so each writes a file of its own and moves it into place. */
    private void convert(Path jpeg, Path webp) {
        if (!Files.isRegularFile(jpeg)) {
            return;
        }
        try {
            Path unfinished = Files.createTempFile(directory, "webp-", ".tmp");
            try {
                write(ImageIO.read(jpeg.toFile()), unfinished, "webp", WEBP_QUALITY);
                Files.move(unfinished, webp, StandardCopyOption.REPLACE_EXISTING);
            } finally {
                Files.deleteIfExists(unfinished);
            }
        } catch (IOException ex) {
            throw new UncheckedIOException("Could not convert the picture", ex);
        }
    }

    /** True for an address returned by {@link #save} whose file is still there. */
    public boolean holds(String url) {
        return url.startsWith(URL_PREFIX) && find(url.substring(URL_PREFIX.length())).isPresent();
    }

    public static BufferedImage read(byte[] upload, long maxPixels) {
        try (ImageInputStream input = ImageIO.createImageInputStream(new ByteArrayInputStream(upload))) {
            Iterator<ImageReader> readers = ImageIO.getImageReaders(input);
            if (!readers.hasNext()) {
                throw unreadable();
            }
            ImageReader reader = readers.next();
            try {
                if (!READABLE_FORMATS.contains(reader.getFormatName().toLowerCase(Locale.ROOT))) {
                    throw unreadable();
                }
                reader.setInput(input, true, true);
                int width = reader.getWidth(0);
                int height = reader.getHeight(0);
                // Checked before decoding: a tiny file can claim a size that would fill the memory.
                if ((long) width * height > maxPixels) {
                    throw new InvalidRequestException("Ảnh quá lớn, chọn ảnh khác giúp shop.");
                }
                ImageReadParam param = reader.getDefaultReadParam();
                int step = Math.max(1, Math.max(width, height) / (2 * SIZES.get(0)));
                param.setSourceSubsampling(step, step, 0, 0);
                return reader.read(0, param);
            } finally {
                reader.dispose();
            }
        } catch (IOException | IllegalArgumentException | IndexOutOfBoundsException ex) {
            throw unreadable();
        }
    }

    private static InvalidRequestException unreadable() {
        return new InvalidRequestException("Không đọc được ảnh này. Chọn ảnh JPG hoặc PNG.");
    }

    /** Halves the picture step by step, because one big jump makes edges jagged. Never enlarges. */
    private static BufferedImage shrink(BufferedImage source, int longestSide) {
        double scale = Math.min(1.0, (double) longestSide / Math.max(source.getWidth(), source.getHeight()));
        int width = Math.max(1, (int) Math.round(source.getWidth() * scale));
        int height = Math.max(1, (int) Math.round(source.getHeight() * scale));

        BufferedImage current = source;
        while (current.getWidth() >= width * 2 && current.getHeight() >= height * 2) {
            current = draw(current, current.getWidth() / 2, current.getHeight() / 2);
        }
        return draw(current, width, height);
    }

    private static BufferedImage draw(BufferedImage source, int width, int height) {
        BufferedImage target = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
        Graphics2D graphics = target.createGraphics();
        try {
            graphics.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
            graphics.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
            graphics.drawImage(source, 0, 0, width, height, Color.WHITE, null);
        } finally {
            graphics.dispose();
        }
        return target;
    }

    private static void write(BufferedImage picture, Path file) throws IOException {
        if (file.toString().endsWith(WEBP)) {
            write(picture, file, "webp", WEBP_QUALITY);
        } else {
            write(picture, file, "jpeg", JPEG_QUALITY);
        }
    }

    private static void write(BufferedImage picture, Path file, String format, float quality) throws IOException {
        ImageWriter writer = ImageIO.getImageWritersByFormatName(format).next();
        try (ImageOutputStream output = ImageIO.createImageOutputStream(file.toFile())) {
            ImageWriteParam param = writer.getDefaultWriteParam();
            param.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
            if (format.equals("webp")) {
                param.setCompressionType("Lossy");
            } else {
                param.setProgressiveMode(ImageWriteParam.MODE_DEFAULT);
            }
            param.setCompressionQuality(quality);
            writer.setOutput(output);
            writer.write(null, new IIOImage(picture, null, null), param);
        } finally {
            writer.dispose();
        }
    }
}
