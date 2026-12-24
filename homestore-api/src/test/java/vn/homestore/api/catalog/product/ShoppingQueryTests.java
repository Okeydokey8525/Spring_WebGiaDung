package vn.homestore.api.catalog.product;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import vn.homestore.api.catalog.product.application.ProductSort;
import vn.homestore.api.catalog.product.application.ShoppingQuery;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;

class ShoppingQueryTests {

    /** An empty price means the text gives none. */
    @ParameterizedTest
    @CsvSource(delimiter = '|', nullValues = "-", value = {
            "cái chảo trên 300.000            | chảo            | 300000  | -",
            "cái chảo dưới 300.000            | chảo            | -       | 300000",
            "chao duoi 300k                   | chao            | -       | 300000",
            "các sản phẩm trên 300.000 đ      | ''              | 300000  | -",
            "đồ dưới 50 nghìn                 | ''              | -       | 50000",
            "chảo từ 100 đến 300              | chảo            | 100000  | 300000",
            "chảo 200-300k                    | chảo            | 200000  | 300000",
            "chảo giá từ 100.000 đến 300.000đ | chảo            | 100000  | 300000",
            "nồi 1-2 triệu                    | nồi             | 1000000 | 2000000",
            "nồi trên 100k dưới 300k          | nồi             | 100000  | 300000",
            "nồi 300k trở lên                 | nồi             | 300000  | -",
            "nồi từ 300 nghìn trở xuống       | nồi             | -       | 300000",
            "quạt dưới 1 triệu rưỡi           | quạt            | -       | 1500000",
            "quạt dưới 1tr5                   | quạt            | -       | 1500000",
            "quạt dưới 1,5 triệu              | quạt            | -       | 1500000",
            "quạt không quá 1 triệu 200       | quạt            | -       | 1200000",
            "chăn khoảng 200k                 | chăn            | 160000  | 240000",
            "chăn giá 200                     | chăn            | 160000  | 240000",
            "kẹo >5k                          | kẹo             | 5000    | -",
            // Not prices
            "chảo 26 cm                       | chảo 26 cm      | -       | -",
            "chảo trên 26 cm                  | chảo trên 26 cm | -       | -",
            "chăn 160-200                     | chăn 160 200    | -       | -",
            "tủ 5 ngăn                        | tủ 5 ngăn       | -       | -",
            "tu 5 ngan                        | tu 5 ngan       | -       | -",
            "tất len cổ cao                   | tất len cổ cao  | -       | -",
            // A goods name that looks like a price word
            "đèn 300k                         | đèn             | 240000  | 360000",
            "den 300k                         | den             | 240000  | 360000",
            "đèn đến 300k                     | đèn             | -       | 300000",
            "tủ 100k đến 300k                 | tủ              | 100000  | 300000",
            "cái ô                            | cái ô           | -       | -",
            "cái dù dưới 100k                 | cái dù          | -       | 100000",
            "cái                              | cái             | -       | -"
    })
    void shouldSplitGoodsFromPrice(String text, String words, BigDecimal min, BigDecimal max) {
        ShoppingQuery query = ShoppingQuery.parse(text);

        assertThat(query.words()).isEqualTo(words);
        assertPrice(query.minPrice(), min);
        assertPrice(query.maxPrice(), max);
    }

    @Test
    void shouldReadOrderAndStock() {
        assertThat(ShoppingQuery.parse("chảo rẻ nhất còn hàng"))
                .isEqualTo(new ShoppingQuery("chảo", null, null, ProductSort.PRICE_ASC, true, false));
        assertThat(ShoppingQuery.parse("hàng bán chạy"))
                .isEqualTo(new ShoppingQuery("", null, null, ProductSort.BEST_SELLING, false, false));
    }

    @Test
    void shouldSurviveOddText() {
        assertThat(ShoppingQuery.parse(null).words()).isEmpty();
        assertThat(ShoppingQuery.parse("%_[ -- ").words()).isEqualTo("%_[ --");
        assertThat(ShoppingQuery.parse("9".repeat(300)).minPrice()).isNull();
        assertThat(ShoppingQuery.parse("dưới 99999999999999999999 triệu").maxPrice()).isNull();
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            "chảo đang giảm giá           | chảo          | DEFAULT          | ",
            "chao giam gia duoi 200k      | chao          | DEFAULT          | 200000",
            "đồ sale                      | ''            | DEFAULT          | ",
            "hàng khuyến mãi giá rẻ       | ''            | PRICE_ASC        | ",
            "chăn giảm giá nhiều nhất     | chăn          | BIGGEST_DISCOUNT | "
    })
    void shouldUnderstandDiscounts(String text, String words, ProductSort sort, BigDecimal max) {
        ShoppingQuery query = ShoppingQuery.parse(text);

        assertThat(query.discountedOnly()).isTrue();
        assertThat(query.words()).isEqualTo(words);
        assertThat(query.sort()).isEqualTo(sort);
        assertPrice(query.maxPrice(), max);
    }

    @ParameterizedTest
    @CsvSource({"trà giảm cân", "chảo giá rẻ", "cân mới nhất"})
    void shouldNotSeeDiscountsElsewhere(String text) {
        assertThat(ShoppingQuery.parse(text).discountedOnly()).isFalse();
    }

    private static void assertPrice(BigDecimal actual, BigDecimal expected) {
        if (expected == null) {
            assertThat(actual).isNull();
        } else {
            assertThat(actual).isEqualByComparingTo(expected);
        }
    }
}
