package vn.homestore.api.content;

import org.junit.jupiter.api.Test;
import vn.homestore.api.content.article.application.ArticleReader;
import vn.homestore.api.content.article.application.ArticleReader.Kind;
import vn.homestore.api.content.article.application.ArticleReader.Reading;
import vn.homestore.api.content.article.domain.ArticleTopic;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class ArticleReaderTests {

    private static final Kind PAN = new Kind(1L, "Chảo");
    private static final Kind BLANKET = new Kind(2L, "Chăn");
    private static final Kind SOCKS = new Kind(3L, "Tất");
    private static final Kind KETTLE = new Kind(4L, "Ấm đun nước");
    private static final List<Kind> KINDS = List.of(PAN, BLANKET, SOCKS, KETTLE);

    private final ArticleReader reader = new ArticleReader();

    @Test
    void shouldFindTheGoodsAnArticleIsAbout() {
        Reading reading = read("Cách giữ chảo chống dính bền lâu", """
                Chảo mới mua về nên rửa qua nước ấm. Đừng cọ chảo bằng búi sắt.
                Đun nước thì dùng ấm đun nước, đừng dùng chảo.""");

        assertThat(reading.kinds().keySet()).containsExactly(1L, 4L);
        assertThat(reading.tags()).startsWith("chảo", "ấm đun nước");
    }

    @Test
    void shouldNotMistakeEverydayWordsForGoods() {
        Reading reading = read("Tất cả bà con chăn nuôi", "Khó khăn tất nhiên có, nhưng hoàn tất rồi thì ấm áp.");

        assertThat(reading.kinds()).isEmpty();
    }

    @Test
    void shouldKnowOtherNamesOfTheSameGoods() {
        assertThat(read("Mùa này đắp mền gì", "Mền nỉ nhẹ mà ấm.").kinds()).containsOnlyKeys(2L);
        assertThat(read("Chon chao cho bep tu", "Chao day tot hon.").kinds()).containsOnlyKeys(1L);
    }

    @Test
    void shouldPutTypedHashtagsFirstAndReadThem() {
        Reading reading = read("Hàng mới về", "Ghé shop xem nhé #chaochongdinh #Đồ_bếp #chaochongdinh");

        assertThat(reading.tags()).startsWith("chaochongdinh", "đồ bếp");
        assertThat(reading.tags()).doesNotHaveDuplicates();
        assertThat(reading.kinds()).containsOnlyKeys(1L);
    }

    @Test
    void shouldSuggestPhrasesTheOwnerRepeats() {
        Reading reading = read("Chuẩn bị mùa lạnh", "Mùa lạnh năm nay đến sớm. Trẻ nhỏ cần giữ ấm khi mùa lạnh tới.");

        assertThat(reading.tags()).containsExactly("mùa lạnh");
    }

    @Test
    void shouldNotSuggestPiecesOfAPhrase() {
        Reading reading = read("Giữ chảo chống dính bền lâu",
                "Lớp chống dính bền hơn khi vặn lửa vừa. Cần đun nước thì dùng ấm đun nước.");

        assertThat(reading.tags()).containsExactly("chảo", "ấm đun nước", "chống dính");
    }

    @Test
    void shouldFollowTheHashtagsTheOwnerChose() {
        assertThat(reader.read("Hàng mới về", "Ghé shop nhé.", List.of("chăn"), KINDS).kinds()).containsOnlyKeys(2L);
        assertThat(reader.read("Hàng mới về", "Ghé shop nhé.", List.of(), KINDS).kinds()).isEmpty();
        assertThat(read("", "").tags()).isEmpty();
    }

    @Test
    void shouldGuessTheTopic() {
        assertThat(reader.topicOf("Cách giữ chảo bền lâu", "")).isEqualTo(ArticleTopic.TIPS);
        assertThat(reader.topicOf("Meo chon chan am", "")).isEqualTo(ArticleTopic.TIPS);
        assertThat(reader.topicOf("Chăn mẫu mới vừa về", "Ghé shop nhé.")).isEqualTo(ArticleTopic.NEW_GOODS);
        assertThat(reader.topicOf("Hàng mới giảm giá", "")).isEqualTo(ArticleTopic.OFFERS);
        assertThat(reader.topicOf("Shop nghỉ Tết từ 27", "")).isEqualTo(ArticleTopic.SHOP_NEWS);
        assertThat(reader.topicOf("Cảm ơn bà con", "Shop cách đây một cây số.")).isEqualTo(ArticleTopic.SHOP_NEWS);
    }

    private Reading read(String title, String body) {
        return reader.read(title, body, null, KINDS);
    }
}
