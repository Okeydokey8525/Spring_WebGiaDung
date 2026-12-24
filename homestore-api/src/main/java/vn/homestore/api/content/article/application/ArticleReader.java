package vn.homestore.api.content.article.application;

import org.springframework.stereotype.Component;
import vn.homestore.api.catalog.product.application.SearchTerm;
import vn.homestore.api.common.text.SearchText;
import vn.homestore.api.content.article.domain.ArticleTopic;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Stream;

/** Reads what the owner wrote: which kinds of goods it is about, which hashtags fit and which topic it belongs to. */
@Component
public class ArticleReader {

    static final int MAX_TAGS = 5;

    /** A mention in the title or a hashtag says more than one in the text. */
    private static final int STRONG_MENTION = 3;
    private static final int MAX_BODY_MENTIONS = 3;
    private static final int LONGEST_PHRASE = 3;

    private static final Pattern HASHTAG = Pattern.compile("#([\\p{L}\\p{N}][\\p{L}\\p{N}_]{0,49})");
    private static final String NOT_IN_WORD = "(?<![\\p{L}\\p{N}])";
    private static final String WORD_END = "(?![\\p{L}\\p{N}])";

    /** Everyday words that contain the name of some goods: "tất cả" is not about socks. */
    private static final Pattern NOT_GOODS = Pattern.compile(NOT_IN_WORD + "(?:"
            + "tất (?:cả|nhiên|niên|bật|tả|yếu|tần tật)|hoàn tất|khó khăn|khăn khít|chăn (?:nuôi|trâu|bò|vịt|dắt)"
            + "|bát ngát|chi ly|ly (?:kỳ|hôn|biệt)|màn (?:hình|đêm|trình diễn)|chiếu (?:phim|sáng|cố)|ấm (?:áp|cúng|no|êm)"
            + "|gối đầu|rổ rá cạp lại)" + WORD_END);

    /** Words that hold a sentence together; a phrase with one of them is no hashtag. */
    private static final Set<String> STOP_WORDS = Set.of(
            "ai", "anh", "bao", "bà", "bạn", "bị", "bởi", "cho", "chị", "chưa", "chỉ", "con", "cái", "các", "còn",
            "có", "cô", "của", "cũng", "cần", "cả", "do", "dùng", "gì", "giờ", "hay", "hơn", "hãy", "họ", "hoặc",
            "khi", "không", "là", "loại", "làm", "lại", "lên", "lúc", "mà", "mình", "mọi", "mỗi", "một", "mua", "món",
            "nào", "này", "nên", "nếu", "nhà", "như", "nhưng", "những", "nhiều", "nhé", "nữa", "phải", "qua", "ra",
            "rất", "rồi", "sau", "sẽ", "shop", "thì", "theo", "thêm", "thể", "trong", "trên", "trước", "tới", "từ",
            "và", "vào", "vẫn", "về", "vì", "với", "xem", "xuống", "đang", "đi", "đã", "đó", "được", "đến", "đều",
            "để", "ở", "ạ", "ơi", "thật", "quá", "ngay", "cùng", "hai", "ba", "hết", "người");

    /** Words that give a topic away. On a tie the earlier topic wins: goods that just arrived with a discount are an offer. */
    private static final Map<ArticleTopic, String> TOPIC_WORDS = topicWords();

    /** One kind of goods the shop sells. */
    public record Kind(Long id, String name) {
    }

    /**
     * @param kinds how strongly each kind is mentioned, strongest first
     * @param tags  hashtags that fit, best first; what the owner typed with a # always comes first
     */
    public record Reading(Map<Long, Integer> kinds, List<String> tags) {
    }

    /** @param chosenTags hashtags the owner already settled on, null to let the text decide */
    public Reading read(String title, String body, List<String> chosenTags, List<Kind> kindsOnSale) {
        List<String> typed = typedTags(title + "\n" + body);
        List<String> strongTags = chosenTags != null ? chosenTags : typed;
        String titleText = clean(title);
        String bodyText = clean(HASHTAG.matcher(body).replaceAll(" "));
        boolean hasAccents = SearchText.hasAccents(titleText + bodyText);

        Map<Long, Integer> weights = new LinkedHashMap<>();
        Map<Long, String> names = new LinkedHashMap<>();
        for (Kind kind : kindsOnSale) {
            Pattern pattern = anyNameOf(kind.name(), hasAccents);
            int weight = Math.min(MAX_BODY_MENTIONS, count(pattern, bodyText))
                    + (count(pattern, titleText) > 0 ? STRONG_MENTION : 0)
                    + (strongTags.stream().anyMatch(tag -> isAbout(tag, kind.name())) ? STRONG_MENTION : 0);
            if (weight > 0) {
                weights.put(kind.id(), weight);
                names.put(kind.id(), SearchText.normalize(kind.name()));
            }
        }
        Map<Long, Integer> strongestFirst = new LinkedHashMap<>();
        weights.entrySet().stream()
                .sorted(Map.Entry.<Long, Integer>comparingByValue(Comparator.reverseOrder()))
                .forEach(entry -> strongestFirst.put(entry.getKey(), entry.getValue()));

        List<String> tags = Stream.of(
                        typed.stream(), strongestFirst.keySet().stream().map(names::get),
                        repeatedPhrases(titleText + "\n" + bodyText, names.values()).stream())
                .flatMap(stream -> stream)
                .collect(ArrayList::new, ArticleReader::addIfNew, ArrayList::addAll);
        return new Reading(strongestFirst, tags.stream().limit(Math.max(MAX_TAGS, typed.size())).toList());
    }

    /** An article without any telling word is a note from the shop. */
    public ArticleTopic topicOf(String title, String body) {
        String titleText = SearchText.normalize(title);
        String bodyText = SearchText.normalize(body);
        boolean hasAccents = SearchText.hasAccents(titleText + bodyText);
        ArticleTopic best = ArticleTopic.SHOP_NEWS;
        int bestWeight = 0;
        for (Map.Entry<ArticleTopic, String> entry : TOPIC_WORDS.entrySet()) {
            String words = hasAccents ? entry.getValue() : SearchText.removeAccents(entry.getValue());
            Pattern pattern = Pattern.compile(NOT_IN_WORD + "(?:" + words + ")" + WORD_END);
            int weight = Math.min(MAX_BODY_MENTIONS, count(pattern, bodyText))
                    + (count(pattern, titleText) > 0 ? STRONG_MENTION : 0);
            if (weight > bestWeight) {
                best = entry.getKey();
                bestWeight = weight;
            }
        }
        return best;
    }

    private static Map<ArticleTopic, String> topicWords() {
        Map<ArticleTopic, String> words = new LinkedHashMap<>();
        words.put(ArticleTopic.OFFERS, "giảm giá|khuyến mãi|khuyến mại|ưu đãi|xả hàng|xả kho|đồng giá|tặng kèm"
                + "|mua \\d+ tặng \\d+");
        words.put(ArticleTopic.SHOP_NEWS, "nghỉ tết|nghỉ lễ|nghỉ bán|lịch nghỉ|mở cửa|đóng cửa|giờ bán|bán lại"
                + "|chuyển địa chỉ|địa chỉ mới|thông báo");
        words.put(ArticleTopic.NEW_GOODS, "hàng mới|hàng về|mới về|vừa về|về hàng|mẫu mới");
        words.put(ArticleTopic.TIPS, "mẹo|bí quyết|kinh nghiệm|làm sao|cách (?!đây|nhiệt|điện|xa|nhau)\\p{L}+"
                + "|bảo quản|nên chọn|nên mua|bền lâu");
        return words;
    }

    private static List<String> typedTags(String text) {
        List<String> tags = new ArrayList<>();
        Matcher match = HASHTAG.matcher(text);
        while (match.find()) {
            addIfNew(tags, SearchText.normalize(match.group(1).replace('_', ' ')));
        }
        return tags;
    }

    private static void addIfNew(List<String> tags, String tag) {
        if (!tag.isBlank() && tags.stream().noneMatch(known -> joined(known).equals(joined(tag)))) {
            tags.add(tag);
        }
    }

    /** "#chaochongdinh" is about "Chảo". */
    private static boolean isAbout(String tag, String kindName) {
        return joined(tag).startsWith(joined(kindName));
    }

    private static String joined(String text) {
        return SearchText.removeAccents(SearchText.normalize(text)).replaceAll("[^a-z0-9]", "");
    }

    private static String clean(String text) {
        return NOT_GOODS.matcher(SearchText.normalize(text)).replaceAll(" . ");
    }

    /** A kind with a one-word name is also known by its other names: "mền" is about "Chăn". */
    private static Pattern anyNameOf(String kindName, boolean hasAccents) {
        List<SearchTerm> terms = SearchTerm.parse(kindName);
        List<String> names = new ArrayList<>(List.of(SearchText.normalize(kindName)));
        if (terms.size() == 1) {
            names.addAll(terms.get(0).synonyms());
        }
        return Pattern.compile(NOT_IN_WORD + "(?:" + String.join("|", names.stream()
                .map(name -> Pattern.quote(hasAccents ? name : SearchText.removeAccents(name))).toList())
                + ")" + WORD_END);
    }

    private static int count(Pattern pattern, String text) {
        return (int) pattern.matcher(text).results().count();
    }

    /** Phrases of two or three words the owner keeps coming back to, the most repeated first. */
    private static List<String> repeatedPhrases(String text, Collection<String> kindNames) {
        Map<String, Integer> counts = new LinkedHashMap<>();
        for (String sentence : text.split("[^\\p{L}\\p{N}\\s]+|\\n")) {
            List<String> words = Arrays.stream(sentence.strip().split("\\s+")).toList();
            for (int start = 0; start < words.size(); start++) {
                for (int end = start + 2; end <= Math.min(words.size(), start + LONGEST_PHRASE); end++) {
                    List<String> phrase = words.subList(start, end);
                    if (phrase.stream().noneMatch(word -> STOP_WORDS.contains(word)
                            || word.length() < 2 || !word.chars().allMatch(Character::isLetter))) {
                        counts.merge(String.join(" ", phrase), 1, Integer::sum);
                    }
                }
            }
        }
        // A phrase that shares a word with a better one is usually the same phrase cut in another place.
        List<String> chosen = new ArrayList<>();
        Set<String> used = new HashSet<>();
        kindNames.forEach(name -> used.addAll(List.of(name.split(" "))));
        counts.entrySet().stream()
                .filter(entry -> entry.getValue() >= 2)
                .sorted(Comparator.comparingInt((Map.Entry<String, Integer> entry) -> -entry.getValue())
                        .thenComparingInt(entry -> entry.getKey().split(" ").length))
                .map(Map.Entry::getKey)
                .forEachOrdered(phrase -> {
                    List<String> words = List.of(phrase.split(" "));
                    if (words.stream().noneMatch(used::contains)) {
                        chosen.add(phrase);
                        used.addAll(words);
                    }
                });
        return chosen;
    }
}
