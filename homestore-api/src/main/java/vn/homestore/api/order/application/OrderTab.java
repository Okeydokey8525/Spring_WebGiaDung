package vn.homestore.api.order.application;

import java.util.Locale;

/** TODO holds orders that need a call, dispatch, a warehouse return or a refund. */
public enum OrderTab {
    TODO, SEND, SHIPPING, RETURNING, DONE, CANCELLED, ALL;

    /** An unknown name shows the work to do, so an old bookmark still opens. */
    public static OrderTab from(String name) {
        for (OrderTab tab : values()) {
            if (tab.name().equals(name.toUpperCase(Locale.ROOT))) {
                return tab;
            }
        }
        return TODO;
    }
}
