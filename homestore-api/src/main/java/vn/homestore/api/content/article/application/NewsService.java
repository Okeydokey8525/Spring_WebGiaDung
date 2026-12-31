package vn.homestore.api.content.article.application;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.homestore.api.content.article.api.NewsResponse;
import vn.homestore.api.content.article.api.PublicArticleSummaryResponse;
import vn.homestore.api.content.article.domain.Article;
import vn.homestore.api.content.article.domain.ArticleTopic;
import vn.homestore.api.content.article.infrastructure.ArticleRankRepository;
import vn.homestore.api.content.article.infrastructure.ArticleRepository;
import vn.homestore.api.common.web.ViewWindow;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Stream;

/** Lays out the news page from what is published and what customers read; the owner only writes. */
@Service
@Transactional(readOnly = true)
public class NewsService {

    private static final int FEATURED = 4;
    private static final int MOST_VIEWED = 8;
    private static final int FEWEST_MOST_VIEWED = 4;
    private static final int POPULAR = 5;
    private static final int FEWEST_POPULAR = 3;
    private static final int HOT_TOPICS = 7;
    private static final int PRODUCTS = 5;
    private static final int BLOCK = 4;
    private static final int FEWEST_IN_BLOCK = 2;

    private final ArticleRepository articleRepository;
    private final ArticleRankRepository rankRepository;
    private final ArticleService articleService;

    public NewsService(ArticleRepository articleRepository, ArticleRankRepository rankRepository,
                       ArticleService articleService) {
        this.articleRepository = articleRepository;
        this.rankRepository = rankRepository;
        this.articleService = articleService;
    }

    public NewsResponse frontPage(LocalDate today) {
        List<Long> featured = rankRepository.findFeatured(today, FEATURED);
        List<Long> mostViewed = atLeast(FEWEST_MOST_VIEWED,
                rankRepository.findMostViewedLately(today, featured, MOST_VIEWED));
        List<Long> popular = atLeast(FEWEST_POPULAR,
                rankRepository.findMostViewedEver(today, POPULAR));

        Page<Article> newest = articleRepository.findPublished(
                today, null, null, PageRequest.of(0, NewsResponse.LATEST_SIZE));
        List<Article> latest = newest.stream().filter(article -> !featured.contains(article.getId())).toList();
        Set<Long> shown = together(featured, latest.stream().map(Article::getId).toList());

        return new NewsResponse(
                hotTopics(today), articleService.summaries(featured), articleService.summaries(mostViewed),
                latest.stream().map(ArticleService::toSummary).toList(), newest.getTotalPages(),
                articleService.summaries(popular), articleService.productsIn(newest.getContent(), PRODUCTS),
                blocks(today, shown));
    }

    public List<PublicArticleSummaryResponse> top(LocalDate today, ViewWindow window) {
        return articleService.summaries(rankRepository.findTop(window.firstDay(today), today, MOST_VIEWED));
    }

    private List<NewsResponse.HotTopic> hotTopics(LocalDate today) {
        Set<String> usedPictures = new HashSet<>();
        List<NewsResponse.HotTopic> topics = new ArrayList<>();
        for (ArticleRankRepository.HotTag tag : rankRepository.findHotTags(today, HOT_TOPICS)) {
            List<String> pictures = articleRepository
                    .findPublished(today, null, tag.name(), PageRequest.of(0, HOT_TOPICS)).stream()
                    .map(Article::getCoverImageUrl).filter(url -> url != null).toList();
            // The same picture twice in a row looks like a mistake, so it is the last choice.
            String picture = pictures.stream().filter(url -> !usedPictures.contains(url)).findFirst()
                    .orElse(pictures.isEmpty() ? null : pictures.get(0));
            usedPictures.add(picture);
            topics.add(new NewsResponse.HotTopic(tag.name(), tag.articles(), picture));
        }
        return topics;
    }

    private List<NewsResponse.TopicBlock> blocks(LocalDate today, Set<Long> shown) {
        List<NewsResponse.TopicBlock> blocks = new ArrayList<>();
        for (ArticleTopic topic : ArticleTopic.values()) {
            List<PublicArticleSummaryResponse> articles = articleRepository
                    .findPublished(today, topic, null, PageRequest.of(0, BLOCK + shown.size())).stream()
                    .filter(article -> !shown.contains(article.getId()))
                    .limit(BLOCK).map(ArticleService::toSummary).toList();
            if (articles.size() >= FEWEST_IN_BLOCK) {
                blocks.add(new NewsResponse.TopicBlock(topic, articles));
            }
        }
        return blocks;
    }

    private static List<Long> atLeast(int fewest, List<Long> ids) {
        return ids.size() < fewest ? List.of() : ids;
    }

    private static Set<Long> together(Collection<Long> first, Collection<Long> second) {
        Set<Long> all = new HashSet<>(first);
        all.addAll(second);
        return all;
    }
}
