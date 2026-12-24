package vn.homestore.api.catalog.product.application;

import vn.homestore.api.common.text.SearchText;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

/**
 * What a customer means by one line of text: "cái chảo dưới 300k còn hàng" is the word "chảo", a highest price and
 * goods in stock. Works with and without diacritics. A diacritic that was typed counts: "đèn 300k" is a lamp, "đến
 * 300k" is a price.
 *
 * @param words what is left to look for, blank when the customer only gave a price or an order
 * @param sort  {@link ProductSort#DEFAULT} when the text does not ask for an order
 */
public record ShoppingQuery(
        String words, BigDecimal minPrice, BigDecimal maxPrice, ProductSort sort, boolean inStockOnly,
        boolean discountedOnly) {

    private static final int MAX_LENGTH = 100;
    private static final BigDecimal THOUSAND = BigDecimal.valueOf(1_000);
    private static final BigDecimal MILLION = BigDecimal.valueOf(1_000_000);
    private static final BigDecimal HIGHEST_PRICE = BigDecimal.valueOf(1_000_000_000);
    /** "2000" next to a name may be a size or a year; without a unit only a longer number is a price. */
    private static final BigDecimal SURELY_A_PRICE = BigDecimal.valueOf(10_000);

    private enum Bound { AT_LEAST, AT_MOST, ABOUT }

    /** Keys have no diacritics, values are the same words written properly. */
    private record Phrase<T>(String text, T meaning) {
        String folded() {
            return SearchText.removeAccents(text);
        }
    }

    private static final List<Phrase<Bound>> BEFORE_PRICE = List.of(
            new Phrase<>("lớn hơn", Bound.AT_LEAST), new Phrase<>("cao hơn", Bound.AT_LEAST),
            new Phrase<>("đắt hơn", Bound.AT_LEAST), new Phrase<>("mắc hơn", Bound.AT_LEAST),
            new Phrase<>("tối thiểu", Bound.AT_LEAST), new Phrase<>("ít nhất", Bound.AT_LEAST),
            new Phrase<>("nhỏ hơn", Bound.AT_MOST), new Phrase<>("thấp hơn", Bound.AT_MOST),
            new Phrase<>("rẻ hơn", Bound.AT_MOST), new Phrase<>("ít hơn", Bound.AT_MOST),
            new Phrase<>("không quá", Bound.AT_MOST), new Phrase<>("tối đa", Bound.AT_MOST),
            new Phrase<>("chưa tới", Bound.AT_MOST), new Phrase<>("chưa đến", Bound.AT_MOST),
            new Phrase<>("trên", Bound.AT_LEAST), new Phrase<>("hơn", Bound.AT_LEAST),
            new Phrase<>("từ", Bound.AT_LEAST), new Phrase<>(">=", Bound.AT_LEAST), new Phrase<>(">", Bound.AT_LEAST),
            new Phrase<>("dưới", Bound.AT_MOST), new Phrase<>("đến", Bound.AT_MOST), new Phrase<>("tới", Bound.AT_MOST),
            new Phrase<>("<=", Bound.AT_MOST), new Phrase<>("<", Bound.AT_MOST),
            new Phrase<>("khoảng", Bound.ABOUT), new Phrase<>("tầm", Bound.ABOUT), new Phrase<>("chừng", Bound.ABOUT));

    private static final Map<String, Bound> AFTER_PRICE = Map.of(
            "tro len", Bound.AT_LEAST, "do len", Bound.AT_LEAST,
            "tro xuong", Bound.AT_MOST, "do xuong", Bound.AT_MOST, "tro lai", Bound.AT_MOST, "do lai", Bound.AT_MOST);

    /** Without diacritics these are also goods: tủ, đèn, tỏi, tấm. At the start of the text the goods win. */
    private static final Set<String> ALSO_GOODS = Set.of("tu", "den", "toi", "tam");

    private static final List<Phrase<ProductSort>> ORDERS = List.of(
            new Phrase<>("giảm giá nhiều nhất", ProductSort.BIGGEST_DISCOUNT),
            new Phrase<>("giảm nhiều nhất", ProductSort.BIGGEST_DISCOUNT),
            new Phrase<>("giảm sâu nhất", ProductSort.BIGGEST_DISCOUNT),
            new Phrase<>("bán chạy nhất", ProductSort.BEST_SELLING), new Phrase<>("bán chạy", ProductSort.BEST_SELLING),
            new Phrase<>("giá rẻ nhất", ProductSort.PRICE_ASC), new Phrase<>("rẻ nhất", ProductSort.PRICE_ASC),
            new Phrase<>("giá rẻ", ProductSort.PRICE_ASC), new Phrase<>("đắt nhất", ProductSort.PRICE_DESC),
            new Phrase<>("mắc nhất", ProductSort.PRICE_DESC), new Phrase<>("mới nhất", ProductSort.DEFAULT),
            new Phrase<>("mới về", ProductSort.DEFAULT));
    private static final Phrase<Boolean> IN_STOCK = new Phrase<>("còn hàng", true);
    private static final List<Phrase<Boolean>> DISCOUNTED = List.of(
            new Phrase<>("đang giảm giá", true), new Phrase<>("được giảm giá", true), new Phrase<>("giảm giá", true),
            new Phrase<>("đang giảm", true), new Phrase<>("đang khuyến mãi", true), new Phrase<>("khuyến mãi", true),
            new Phrase<>("khuyến mại", true), new Phrase<>("hạ giá", true), new Phrase<>("đang sale", true),
            new Phrase<>("flash sale", true), new Phrase<>("sale", true));

    /** Words around the goods that no product name needs. */
    private static final Set<String> FILLERS = Set.of(
            "cái", "chiếc", "các", "những", "món", "mua", "tìm", "nào", "sản", "phẩm");
    private static final Set<String> FOLDED_FILLERS = folded(FILLERS);
    /** "đồ dưới 50k" is any goods, but "đồ chơi" is not. */
    private static final Set<String> ANY_GOODS = folded(Set.of("hàng", "đồ", "giá", "có", "loại"));
    private static final Set<String> UMBRELLAS = Set.of("o", "du");

    private static final String NOT_IN_WORD = "(?<![\\p{L}\\p{N}])";
    private static final String WORD_END = "(?![\\p{L}\\p{N}])";
    /** After a number without a currency these make it a size or a count. */
    private static final Pattern MEASURE = Pattern.compile(
            "\\s*(?:cm|mm|m|met|lit|l|kg|g|gam|gram|ml|inch|w|cai|chiec|bo|mon|hop|goi|doi|con|nguoi|tang|ngan|lop|x)"
                    + WORD_END + ".*");
    private static final Pattern RANGE = Pattern.compile(
            "(?:" + NOT_IN_WORD + "(?<word>tu|khoang|tam|gia)\\s+)?(?:gia\\s+)?(?:tu\\s+)?"
                    + money(1) + "\\s*(?:[-–]|(?:den|toi)\\s)\\s*" + money(2));
    private static final Pattern PRICE = Pattern.compile(
            "(?:" + NOT_IN_WORD + "(?<gia>gia)\\s+)?(?:" + NOT_IN_WORD + "(?<word>"
                    + BEFORE_PRICE.stream().map(Phrase::folded).collect(Collectors.joining("|"))
                    + ")\\s*(?:gia\\s+)?)?" + money(1)
                    + "(?:\\s*(?<after>" + String.join("|", AFTER_PRICE.keySet()) + ")" + WORD_END + ")?");

    private static String money(int index) {
        return ("(?<number#>\\d{1,3}(?:[.,]\\d{3})+|\\d+(?:[.,]\\d{1,2})?)"
                + "\\s*(?:(?<million#>trieu|tr)(?:\\s*(?<rest#>ruoi|\\d{1,3}(?:\\s*(?:nghin|ngan|k))?)" + WORD_END + ")?"
                + "|(?<thousand#>nghin|ngan|k))?(?:\\s*(?<dong#>dong|vnd|d))?(?![\\p{L}\\p{N}]|[.,]\\d)")
                .replace("#", String.valueOf(index));
    }

    public static ShoppingQuery parse(String query) {
        if (query == null || query.isBlank()) {
            return new ShoppingQuery("", null, null, ProductSort.DEFAULT, false, false);
        }
        String text = SearchText.normalize(query).replaceAll("\\s+", " ");
        if (text.length() > MAX_LENGTH) {
            text = text.substring(0, MAX_LENGTH);
        }
        return new Reader(text).read();
    }

    /** Cuts out what it understands, so every step sees only what the steps before left over. */
    private static final class Reader {

        private String text;
        /** Same length as {@code text}, so a position in one is a position in the other. */
        private String folded;
        private BigDecimal min;
        private BigDecimal max;

        private Reader(String text) {
            keep(text);
        }

        private ShoppingQuery read() {
            ProductSort sort = readOrder(ProductSort.BIGGEST_DISCOUNT);
            boolean discounted = sort != null;
            // Before the prices: "giảm giá dưới 100k" would otherwise lose its "giá" to the price.
            for (Phrase<Boolean> phrase : DISCOUNTED) {
                discounted |= cut(phrase);
            }
            if (!readRange()) {
                // Two bounds may be written apart: "trên 100k dưới 300k".
                while (readPrice()) {
                    if (min != null && max != null) {
                        break;
                    }
                }
            }
            if (min != null && max != null && min.compareTo(max) > 0) {
                BigDecimal lower = max;
                max = min;
                min = lower;
            }
            boolean inStock = cut(IN_STOCK);
            for (ProductSort order : ProductSort.values()) {
                sort = sort == null ? readOrder(order) : sort;
            }
            boolean understood = min != null || max != null || sort != null || inStock || discounted;
            return new ShoppingQuery(
                    words(understood), min, max, sort == null ? ProductSort.DEFAULT : sort, inStock, discounted);
        }

        private ProductSort readOrder(ProductSort wanted) {
            for (Phrase<ProductSort> order : ORDERS) {
                if (order.meaning() == wanted && cut(order)) {
                    return wanted;
                }
            }
            return null;
        }

        private boolean readRange() {
            Matcher match = RANGE.matcher(folded);
            int from = 0;
            while (match.find(from)) {
                from = match.end();
                String word = match.group("word");
                boolean isPriceWord = word != null && isWritten(match, "word", switch (word) {
                    case "tu" -> "từ";
                    case "khoang" -> "khoảng";
                    case "tam" -> "tầm";
                    default -> "giá";
                });
                boolean hasUnit = hasUnit(match, 1) || hasUnit(match, 2);
                BigDecimal low = number(match, 1);
                BigDecimal high = number(match, 2);
                boolean looksLikePrice = hasUnit
                        || (isPriceWord || low.max(high).compareTo(SURELY_A_PRICE) >= 0)
                        && !MEASURE.matcher(folded.substring(match.end())).matches();
                if (!looksLikePrice || isInsideWord(match.start())) {
                    continue;
                }
                low = amount(match, 1);
                high = amount(match, 2);
                if (!hasUnit(match, 1) && low.compareTo(THOUSAND) < 0) {
                    low = low.multiply(match.group("million2") != null ? MILLION : THOUSAND);
                }
                if (!hasUnit(match, 2) && high.compareTo(THOUSAND) < 0) {
                    high = high.multiply(THOUSAND);
                }
                if (low.max(high).compareTo(HIGHEST_PRICE) > 0) {
                    continue;
                }
                min = low;
                max = high;
                cut(word == null || isPriceWord ? match.start() : match.end("word"), match.end());
                return true;
            }
            return false;
        }

        private boolean readPrice() {
            Matcher match = PRICE.matcher(folded);
            int from = 0;
            while (match.find(from)) {
                from = match.end();
                String word = match.group("word");
                Bound bound = word == null ? null : boundOf(match, word);
                String after = match.group("after");
                boolean hasPriceWord = bound != null || after != null || match.group("gia") != null;

                BigDecimal amount = amount(match, 1);
                if (!hasUnit(match, 1)) {
                    boolean isPrice = hasPriceWord || amount.compareTo(SURELY_A_PRICE) >= 0;
                    if (!isPrice || MEASURE.matcher(folded.substring(match.end())).matches()) {
                        continue;
                    }
                    if (amount.compareTo(THOUSAND) < 0) {
                        amount = amount.multiply(THOUSAND);
                    }
                } else if (isShelf(match, hasPriceWord)) {
                    continue;
                }
                if (amount.signum() == 0 || amount.compareTo(HIGHEST_PRICE) > 0
                        || (word == null && isInsideWord(match.start()))) {
                    continue;
                }

                if (after != null) {
                    bound = AFTER_PRICE.get(after);
                }
                if (bound == Bound.AT_LEAST) {
                    min = amount;
                } else if (bound == Bound.AT_MOST) {
                    max = amount;
                } else {
                    min = amount.multiply(new BigDecimal("0.8"));
                    max = amount.multiply(new BigDecimal("1.2"));
                }
                boolean isWordGoods = word != null && boundOf(match, word) == null;
                cut(isWordGoods ? match.end("word") : match.start(), match.end());
                return true;
            }
            return false;
        }

        /** "tủ 5 ngăn" has five shelves. Without diacritics "5 ngan" is only a price next to a price word. */
        private boolean isShelf(Matcher match, boolean hasPriceWord) {
            if (!"ngan".equals(match.group("thousand1"))) {
                return false;
            }
            String typed = original(match, "thousand1");
            return typed.equals("ngăn") || (!hasPriceWord && !SearchText.hasAccents(typed));
        }

        private Bound boundOf(Matcher match, String word) {
            if (match.start("word") == 0 && ALSO_GOODS.contains(word) && !SearchText.hasAccents(original(match, "word"))
                    && match.group("after") == null) {
                return null;
            }
            return BEFORE_PRICE.stream()
                    .filter(phrase -> phrase.folded().equals(word) && isWritten(match, "word", phrase.text()))
                    .map(Phrase::meaning)
                    .findFirst().orElse(null);
        }

        private String words(boolean understood) {
            List<String> kept = new ArrayList<>();
            String[] all = text.split("[^\\p{L}\\p{N}]+");
            for (int index = 0; index < all.length; index++) {
                String word = all[index];
                boolean isFiller = SearchText.hasAccents(word)
                        ? FILLERS.contains(word) : FOLDED_FILLERS.contains(word);
                boolean isUmbrella = index + 1 < all.length
                        && UMBRELLAS.contains(SearchText.removeAccents(all[index + 1]));
                if (!word.isEmpty() && (!isFiller || isUmbrella)) {
                    kept.add(word);
                }
            }
            if (understood && kept.stream().map(SearchText::removeAccents).allMatch(ANY_GOODS::contains)) {
                return "";
            }
            return kept.isEmpty() ? text.strip() : String.join(" ", kept);
        }

        private boolean cut(Phrase<?> phrase) {
            Matcher match = Pattern.compile(NOT_IN_WORD + "(?<word>" + phrase.folded() + ")" + WORD_END).matcher(folded);
            if (!match.find() || !isWritten(match, "word", phrase.text())) {
                return false;
            }
            cut(match.start(), match.end());
            return true;
        }

        private void cut(int start, int end) {
            keep((text.substring(0, start) + " " + text.substring(end)).strip());
        }

        private void keep(String rest) {
            String withoutAccents = SearchText.removeAccents(rest);
            text = withoutAccents.length() == rest.length() ? rest : withoutAccents;
            folded = withoutAccents;
        }

        private String original(Matcher match, String group) {
            return text.substring(match.start(group), match.end(group));
        }

        private boolean isWritten(Matcher match, String group, String properly) {
            String typed = original(match, group);
            return !SearchText.hasAccents(typed) || typed.equals(properly);
        }

        private boolean isInsideWord(int start) {
            return start > 0 && (Character.isLetterOrDigit(folded.charAt(start - 1))
                    || ".,".indexOf(folded.charAt(start - 1)) >= 0);
        }

        private static boolean hasUnit(Matcher match, int index) {
            return match.group("million" + index) != null || match.group("thousand" + index) != null
                    || match.group("dong" + index) != null;
        }

        private static BigDecimal number(Matcher match, int index) {
            String number = match.group("number" + index);
            return new BigDecimal(number.matches("\\d{1,3}(?:[.,]\\d{3})+")
                    ? number.replaceAll("[.,]", "") : number.replace(',', '.'));
        }

        /** "1 triệu rưỡi" and "1tr5" are 1.500.000, "1 triệu 200" is 1.200.000. */
        private static BigDecimal amount(Matcher match, int index) {
            BigDecimal number = number(match, index);
            if (match.group("thousand" + index) != null) {
                return number.multiply(THOUSAND);
            }
            if (match.group("million" + index) == null) {
                return number;
            }
            String rest = match.group("rest" + index);
            BigDecimal more = BigDecimal.ZERO;
            if ("ruoi".equals(rest)) {
                more = BigDecimal.valueOf(500_000);
            } else if (rest != null) {
                String digits = rest.replaceAll("\\D", "");
                boolean isTenth = digits.length() == 1 && digits.equals(rest);
                more = new BigDecimal(digits).multiply(isTenth ? BigDecimal.valueOf(100_000) : THOUSAND);
            }
            return number.multiply(MILLION).add(more);
        }
    }

    private static Set<String> folded(Set<String> words) {
        return words.stream().map(SearchText::removeAccents).collect(Collectors.toUnmodifiableSet());
    }
}
