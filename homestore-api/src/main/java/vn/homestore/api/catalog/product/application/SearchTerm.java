package vn.homestore.api.catalog.product.application;

import vn.homestore.api.common.text.SearchText;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * One thing the customer typed, plus other names for the same goods.
 *
 * @param text      as typed, one word or a known phrase such as "bật lửa"
 * @param synonyms  other names, always written with full diacritics
 * @param wholeWord true for a known name: "vớ" must not match "vớt". Other words match from their beginning, so
 *                  results appear while the customer is still typing.
 */
public record SearchTerm(String text, List<String> synonyms, boolean wholeWord) {

    private static final int MAX_QUERY_LENGTH = 100;
    private static final int MAX_TERMS = 8;
    private static final int LONGEST_PHRASE = 3;

    /** Northern and southern names for the same goods. Add a line here when customers use another word. */
    private static final List<List<String>> SAME_GOODS = List.of(
            List.of("chăn", "mền"),
            List.of("tất", "vớ"),
            List.of("màn", "mùng"),
            List.of("bát", "chén"),
            List.of("cốc", "ly"),
            List.of("thìa", "muỗng"),
            List.of("nồi", "xoong"),
            List.of("chậu", "thau"),
            List.of("phích", "bình thủy"),
            List.of("ga giường", "drap"),
            List.of("khăn lau", "giẻ lau"),
            List.of("thùng rác", "sọt rác"),
            List.of("bật lửa", "hộp quẹt"),
            List.of("cái ô", "cái dù")
    );

    public static List<SearchTerm> parse(String query) {
        if (query == null) {
            return List.of();
        }
        String text = SearchText.normalize(query);
        if (text.length() > MAX_QUERY_LENGTH) {
            text = text.substring(0, MAX_QUERY_LENGTH);
        }
        List<String> words = Arrays.stream(text.split("[^\\p{L}\\p{N}]+")).filter(word -> !word.isEmpty()).toList();

        List<SearchTerm> terms = new ArrayList<>();
        int position = 0;
        while (position < words.size() && terms.size() < MAX_TERMS) {
            SearchTerm term = new SearchTerm(words.get(position), List.of(), false);
            int next = position + 1;
            for (int end = Math.min(position + LONGEST_PHRASE, words.size()); end > position; end--) {
                SearchTerm known = known(String.join(" ", words.subList(position, end)));
                if (known != null) {
                    term = known;
                    next = end;
                    break;
                }
            }
            terms.add(term);
            position = next;
        }
        return terms;
    }

    /** Every word of the known names, so a mistyped "menf" can still become "mền". */
    static Set<String> knownWords() {
        return SAME_GOODS.stream().flatMap(List::stream)
                .flatMap(name -> Arrays.stream(name.split(" ")))
                .collect(Collectors.toUnmodifiableSet());
    }

    private static SearchTerm known(String phrase) {
        boolean typedWithAccents = SearchText.hasAccents(phrase);
        Set<String> otherNames = new LinkedHashSet<>();
        boolean found = false;
        for (List<String> names : SAME_GOODS) {
            for (String name : names) {
                if (name.equals(phrase) || (!typedWithAccents && SearchText.removeAccents(name).equals(phrase))) {
                    found = true;
                    names.stream().filter(other -> !other.equals(name)).forEach(otherNames::add);
                }
            }
        }
        return found ? new SearchTerm(phrase, List.copyOf(otherNames), true) : null;
    }
}
