package vn.homestore.api.order.application;

import java.util.Locale;

/** TODO holds every order the shop still has to act on: call back, pack and send, or give money back. */
public enum OrderTab {
    TODO, SHIPPING, DONE, CANCELLED, ALL;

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
