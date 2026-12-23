package vn.homestore.api.catalog.product;

import org.junit.jupiter.api.Test;
import vn.homestore.api.catalog.product.application.SearchTerm;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class SearchTermTests {

    @Test
    void shouldKeepUnknownWordsAndAddOtherNamesToKnownGoods() {
        assertThat(SearchTerm.parse("  Mền   nỉ ")).containsExactly(
                new SearchTerm("mền", List.of("chăn"), true),
                new SearchTerm("nỉ", List.of(), false));
    }

    @Test
    void shouldRecognisePhrasesWithAndWithoutDiacritics() {
        assertThat(SearchTerm.parse("bật lửa ga")).containsExactly(
                new SearchTerm("bật lửa", List.of("hộp quẹt"), true),
                new SearchTerm("ga", List.of(), false));
        assertThat(SearchTerm.parse("hop quet")).containsExactly(
                new SearchTerm("hop quet", List.of("bật lửa"), true));
    }

    @Test
    void shouldIgnorePunctuationAndLimitLength() {
        assertThat(SearchTerm.parse("%_[ -- ")).isEmpty();
        assertThat(SearchTerm.parse(null)).isEmpty();
        assertThat(SearchTerm.parse("a b c d e f g h i k l")).hasSize(8);
    }
}
