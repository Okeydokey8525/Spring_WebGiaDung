package vn.homestore.api.catalog.goods.application;

import java.util.Locale;

public enum GoodsTab {
    ALL, SELLING, LOW, OUT, HIDDEN;

    /** An unknown name shows everything, so an old bookmark still opens. */
    public static GoodsTab from(String name) {
        for (GoodsTab tab : values()) {
            if (tab.name().equals(name.toUpperCase(Locale.ROOT))) {
                return tab;
            }
        }
        return ALL;
    }
}
