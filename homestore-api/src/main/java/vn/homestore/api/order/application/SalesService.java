package vn.homestore.api.order.application;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.homestore.api.catalog.goods.api.GoodsPageResponse;
import vn.homestore.api.catalog.goods.infrastructure.GoodsListRepository;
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

    public SalesService(SalesRepository salesRepository, GoodsListRepository goodsListRepository) {
        this.salesRepository = salesRepository;
        this.goodsListRepository = goodsListRepository;
    }

    /** Days follow the clock of the machine, the same clock that stamps new orders. */
    public SalesResponse summarize(SalesPeriod period, LocalDate today) {
        SalesPeriod.Range range = period.on(today);
        List<Day> days = salesRepository.daily(range.from(), range.to());

        return new SalesResponse(
                range.from(),
                range.to().minusDays(1),
                range.previousFrom(),
                range.previousTo().minusDays(1),
                sum(days, Day::sales),
                sum(days, Day::notPaid),
                days.stream().mapToLong(Day::orders).sum(),
                sum(salesRepository.daily(range.previousFrom(), range.previousTo()), Day::sales),
                salesRepository.countCancelled(range.from(), range.to()),
                salesRepository.waiting(),
                period.isByMonth(),
                bars(days, range, period.isByMonth()),
                bestSellers(range)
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
                    first, sum(inside, Day::sales), inside.stream().mapToLong(Day::orders).sum()));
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
