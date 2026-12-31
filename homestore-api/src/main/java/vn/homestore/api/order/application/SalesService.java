package vn.homestore.api.order.application;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.homestore.api.catalog.goods.api.GoodsPageResponse;
import vn.homestore.api.catalog.goods.infrastructure.GoodsListRepository;
import vn.homestore.api.catalog.product.infrastructure.ProductViewRepository;
import vn.homestore.api.order.api.SalesResponse;
import vn.homestore.api.order.infrastructure.SalesRepository;
import vn.homestore.api.order.infrastructure.SalesRepository.Day;
import vn.homestore.api.order.infrastructure.SalesRepository.SoldGoods;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.function.Function;

@Service
@Transactional(readOnly = true)
public class SalesService {

    private static final int BEST_SELLERS = 10;

    private final SalesRepository salesRepository;
    private final GoodsListRepository goodsListRepository;
    private final ProductViewRepository productViewRepository;

    public SalesService(SalesRepository salesRepository, GoodsListRepository goodsListRepository,
                        ProductViewRepository productViewRepository) {
        this.salesRepository = salesRepository;
        this.goodsListRepository = goodsListRepository;
        this.productViewRepository = productViewRepository;
    }

    /** The server clock follows shop time, the same clock that stamps new orders. */
    public SalesResponse summarize(SalesPeriod period, LocalDate today) {
        SalesPeriod.Range range = period.on(today);
        List<Day> days = salesRepository.daily(range.from(), range.to());
        List<Day> previousDays = salesRepository.daily(range.previousFrom(), range.previousTo());
        var viewed = productViewRepository.ranked(range.from(), range.to(), BEST_SELLERS);

        return new SalesResponse(
                range.from(),
                range.to().minusDays(1),
                range.previousFrom(),
                range.previousTo().minusDays(1),
                sum(days, Day::sales),
                sum(days, Day::refunded),
                sum(days, Day::netSales),
                sum(days, Day::notPaid),
                days.stream().mapToLong(Day::orders).sum(),
                sum(previousDays, Day::sales),
                sum(previousDays, Day::netSales),
                salesRepository.countCancelled(range.from(), range.to()),
                salesRepository.waiting(),
                period.isByMonth(),
                bars(days, range, period.isByMonth()),
                bestSellers(range),
                viewed.isEmpty() ? 0 : viewed.get(0).total(),
                viewed.stream().map(row -> new SalesResponse.ViewedProduct(
                        row.id(), row.name(), row.slug(), row.views())).toList()
        );
    }

    /** One bar for every day or month of the period, including those without sales. */
    private static List<SalesResponse.Bar> bars(List<Day> days, SalesPeriod.Range range, boolean byMonth) {
        List<SalesResponse.Bar> bars = new ArrayList<>();
        for (LocalDate start = range.from(); start.isBefore(range.to());) {
            LocalDate first = start;
            LocalDate next = byMonth ? start.plusMonths(1) : start.plusDays(1);
            List<Day> inside = days.stream()
                    .filter(day -> !day.date().isBefore(first) && day.date().isBefore(next))
                    .toList();
            bars.add(new SalesResponse.Bar(
                    first, sum(inside, Day::sales), sum(inside, Day::refunded), sum(inside, Day::netSales),
                    inside.stream().mapToLong(Day::orders).sum()));
            start = next;
        }
        return bars;
    }

    private List<SalesResponse.BestSeller> bestSellers(SalesPeriod.Range range) {
        List<SoldGoods> sold = salesRepository.bestSellers(range.from(), range.to(), BEST_SELLERS);
        Map<Long, GoodsPageResponse.Row> inShop =
                goodsListRepository.findByIds(sold.stream().map(SoldGoods::productId).toList());
        return sold.stream().map(goods -> {
            GoodsPageResponse.Row row = inShop.get(goods.productId());
            return new SalesResponse.BestSeller(
                    goods.productId(),
                    row == null ? goods.name() : row.name(),
                    row == null || row.imageUrl() == null ? goods.imageUrl() : row.imageUrl(),
                    goods.quantity(),
                    goods.sales(),
                    row == null ? null : row.quantity(),
                    row != null && row.soldOut(),
                    row != null && row.runningLow());
        }).toList();
    }

    private static BigDecimal sum(List<Day> days, Function<Day, BigDecimal> amount) {
        return days.stream().map(amount).reduce(BigDecimal.ZERO, BigDecimal::add);
    }
}
