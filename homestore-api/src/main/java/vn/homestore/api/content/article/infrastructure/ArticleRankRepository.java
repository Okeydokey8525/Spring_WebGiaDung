package vn.homestore.api.content.article.infrastructure;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;
import vn.homestore.api.common.text.SearchText;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;

/** Orders published articles by what customers read, and finds the ones a text is in. Returns ids only. */
@Repository
public class ArticleRankRepository {

    private static final int RECENT_DAYS = 30;
    private static final int HOT_TAG_DAYS = 180;

    private static final String PUBLISHED = """
            FROM dbo.articles a
            OUTER APPLY (
                SELECT SUM(v.views) AS ever, SUM(CASE WHEN v.viewed_on > :recent THEN v.views END) AS recent
                FROM dbo.article_views v WHERE v.article_id = a.id
            ) seen
            WHERE a.is_hidden = 0 AND a.published_on <= :today AND a.id NOT IN (:shown)
            """;

    public record HotTag(String name, long articles) {
    }

    /** @param ids one page of the articles found, best first */
    public record Found(List<Long> ids, long total) {
    }

    private final NamedParameterJdbcTemplate jdbc;

    public ArticleRankRepository(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** Does nothing for an article customers cannot read yet. HOLDLOCK keeps two first views from both inserting. */
    public void count(String slug, LocalDate day) {
        jdbc.update("""
                MERGE dbo.article_views WITH (HOLDLOCK) AS counted
                USING (SELECT id FROM dbo.articles WHERE slug = :slug AND is_hidden = 0 AND published_on <= :day) AS article
                ON counted.article_id = article.id AND counted.viewed_on = :day
                WHEN MATCHED THEN UPDATE SET views = counted.views + 1
                WHEN NOT MATCHED THEN INSERT (article_id, viewed_on, views) VALUES (article.id, :day, 1);
                """, new MapSqlParameterSource("slug", slug).addValue("day", day));
    }

    /**
     * Articles with a picture. Views of the last month push an article up and every day of age pulls it down, so new
     * articles lead by themselves and a well-read one stays longer.
     */
    public List<Long> findFeatured(LocalDate today, int limit) {
        return ids(PUBLISHED + """
                    AND a.cover_image_url IS NOT NULL
                ORDER BY (COALESCE(seen.recent, 0) + 1) / POWER(DATEDIFF(DAY, a.published_on, :today) + 2.0, 1.5) DESC,
                    a.published_on DESC, a.id DESC
                """, today, List.of(), limit);
    }

    public List<Long> findMostViewedLately(LocalDate today, Collection<Long> shown, int limit) {
        return ids(PUBLISHED + " AND seen.recent > 0 ORDER BY seen.recent DESC, a.published_on DESC, a.id DESC",
                today, shown, limit);
    }

    public List<Long> findMostViewedEver(LocalDate today, int limit) {
        return ids(PUBLISHED + " AND seen.ever > 0 ORDER BY seen.ever DESC, a.published_on DESC, a.id DESC",
                today, List.of(), limit);
    }

    public List<Long> findTop(LocalDate from, LocalDate today, int limit) {
        return jdbc.queryForList("""
                SELECT TOP (:limit) a.id
                FROM dbo.article_views v JOIN dbo.articles a ON a.id = v.article_id
                WHERE v.viewed_on BETWEEN :from AND :today AND a.is_hidden = 0 AND a.published_on <= :today
                GROUP BY a.id, a.published_on
                HAVING SUM(CAST(v.views AS bigint)) > 0
                ORDER BY SUM(CAST(v.views AS bigint)) DESC, a.published_on DESC, a.id DESC
                """, new MapSqlParameterSource("from", from).addValue("today", today).addValue("limit", limit), Long.class);
    }

    /** Hashtags at least two articles share; every article and every view of the last month counts. */
    public List<HotTag> findHotTags(LocalDate today, int limit) {
        return jdbc.query("""
                SELECT TOP (:limit) t.name, COUNT(*) AS articles
                FROM dbo.article_tags t
                JOIN dbo.articles a ON a.id = t.article_id
                OUTER APPLY (
                    SELECT SUM(v.views) AS recent FROM dbo.article_views v
                    WHERE v.article_id = a.id AND v.viewed_on > :recent
                ) seen
                WHERE a.is_hidden = 0 AND a.published_on <= :today AND a.published_on > :oldest
                GROUP BY t.name
                HAVING COUNT(*) >= 2
                ORDER BY COUNT(*) * 5 + SUM(COALESCE(seen.recent, 0)) DESC, MAX(a.published_on) DESC, t.name
                """, days(today).addValue("oldest", today.minusDays(HOT_TAG_DAYS)).addValue("limit", limit),
                (row, index) -> new HotTag(row.getString("name"), row.getLong("articles")));
    }

    /**
     * Every word must be in the title, the text or a hashtag; articles with all words in the title come first.
     * Words typed with diacritics must match them, and only if that finds nothing are diacritics ignored.
     */
    public Found search(String text, LocalDate today, int page, int size) {
        List<String> words = List.of(SearchText.normalize(text).split("[^\\p{L}\\p{N}]+")).stream()
                .filter(word -> !word.isEmpty()).distinct().limit(8).toList();
        if (words.isEmpty()) {
            return new Found(List.of(), 0);
        }
        boolean typedWithAccents = SearchText.hasAccents(text);
        Found found = search(words, typedWithAccents, today, page, size);
        return found.total() == 0 && typedWithAccents ? search(words, false, today, page, size) : found;
    }

    private Found search(List<String> words, boolean withAccents, LocalDate today, int page, int size) {
        MapSqlParameterSource params = new MapSqlParameterSource("today", today)
                .addValue("skip", (long) page * size).addValue("size", size);
        StringBuilder inAll = new StringBuilder();
        StringBuilder inTitle = new StringBuilder("1 = 1");
        for (int index = 0; index < words.size(); index++) {
            String word = withAccents ? words.get(index) : SearchText.removeAccents(words.get(index));
            params.addValue("word" + index, "%" + word + "%");
            inAll.append(" AND ").append(like("t.all_text", index, withAccents));
            inTitle.append(" AND ").append(like("a.title", index, withAccents));
        }
        String from = """
                FROM dbo.articles a
                CROSS APPLY (
                    SELECT CONCAT(a.title, N' | ', a.body, N' | ',
                        (SELECT STRING_AGG(tag.name, N' | ') FROM dbo.article_tags tag WHERE tag.article_id = a.id)
                    ) AS all_text
                ) t
                WHERE a.is_hidden = 0 AND a.published_on <= :today
                """ + inAll;
        Long total = jdbc.queryForObject("SELECT COUNT(*) " + from, params, Long.class);
        List<Long> ids = jdbc.queryForList("SELECT a.id " + from + " ORDER BY CASE WHEN " + inTitle
                + " THEN 0 ELSE 1 END, a.published_on DESC, a.id DESC OFFSET :skip ROWS FETCH NEXT :size ROWS ONLY",
                params, Long.class);
        return new Found(ids, total == null ? 0 : total);
    }

    /** The accent-free collation still keeps đ apart from d. */
    private static String like(String column, int index, boolean withAccents) {
        String text = withAccents ? column + " COLLATE Vietnamese_100_CI_AS"
                : "REPLACE(REPLACE(" + column + " COLLATE Latin1_General_100_BIN2, N'đ', N'd'), N'Đ', N'D')"
                        + " COLLATE Latin1_General_100_CI_AI";
        return text + " LIKE :word" + index;
    }

    private List<Long> ids(String fromPublished, LocalDate today, Collection<Long> shown, int limit) {
        // An empty list would make "IN ()"; no article has the id 0.
        return jdbc.queryForList("SELECT TOP (:limit) a.id " + fromPublished,
                days(today).addValue("limit", limit).addValue("shown", shown.isEmpty() ? List.of(0L) : shown),
                Long.class);
    }

    private static MapSqlParameterSource days(LocalDate today) {
        return new MapSqlParameterSource("today", today).addValue("recent", today.minusDays(RECENT_DAYS));
    }
}
