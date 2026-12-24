package vn.homestore.api.catalog.product.application;

import vn.homestore.api.common.text.SearchText;

import java.util.ArrayList;
import java.util.Collection;
import java.util.List;

/** Replaces a word no product has by the word the customer most likely meant. */
final class SpellingGuess {

    /** Shorter words have too many neighbours one letter away. */
    private static final int SHORTEST_GUESS = 4;

    private SpellingGuess() {
    }

    static String correct(String text, Collection<String> nameWords) {
        List<String> known = new ArrayList<>(nameWords);
        known.addAll(SearchTerm.knownWords());
        List<String> foldedKnown = known.stream().map(SpellingGuess::fold).distinct().sorted().toList();

        List<String> words = new ArrayList<>();
        for (String word : text.split(" ")) {
            String folded = fold(word);
            boolean isKnown = foldedKnown.stream().anyMatch(name -> name.startsWith(folded));
            words.add(isKnown || folded.isEmpty() || !folded.chars().allMatch(Character::isLetter)
                    ? word : guess(word, folded, foldedKnown));
        }
        return String.join(" ", words);
    }

    /** Gives the word back as typed when nothing is close. */
    private static String guess(String word, String folded, List<String> known) {
        String withoutTelex = withoutTelex(folded);
        if (known.contains(withoutTelex)) {
            return withoutTelex;
        }
        if (folded.length() < SHORTEST_GUESS) {
            return word;
        }
        return known.stream().filter(name -> name.length() >= SHORTEST_GUESS - 1 && isOneSlipAway(folded, name))
                .findFirst().orElse(word);
    }

    /** "chaor" and "thowts" are "chảo" and "thớt" typed while the Vietnamese keyboard was off. */
    private static String withoutTelex(String word) {
        String tone = word.replaceAll("(?<=[aeiouyw].{0,3})[sfrxj]$", "");
        return tone.replaceAll("([aeod])\\1", "$1").replace("w", "");
    }

    /** One letter added, missing, wrong, or two neighbours swapped. */
    private static boolean isOneSlipAway(String typed, String name) {
        int difference = typed.length() - name.length();
        if (Math.abs(difference) > 1) {
            return false;
        }
        int start = 0;
        int shorter = Math.min(typed.length(), name.length());
        while (start < shorter && typed.charAt(start) == name.charAt(start)) {
            start++;
        }
        if (difference != 0) {
            String longer = difference > 0 ? typed : name;
            String other = difference > 0 ? name : typed;
            return longer.substring(start + 1).equals(other.substring(start));
        }
        if (start >= shorter - 1 || typed.substring(start + 1).equals(name.substring(start + 1))) {
            return true;
        }
        return typed.charAt(start) == name.charAt(start + 1) && typed.charAt(start + 1) == name.charAt(start)
                && typed.substring(start + 2).equals(name.substring(start + 2));
    }

    private static String fold(String word) {
        return SearchText.removeAccents(SearchText.normalize(word));
    }
}
