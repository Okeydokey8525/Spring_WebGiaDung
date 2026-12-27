const SIZE = 96;

/** Gắn vào biểu tượng giỏ hàng: ảnh món bay tới đây. */
export const cartTarget = { 'data-gio-hang': '' };

/** Máy tính và điện thoại có giỏ ở hai chỗ, chỗ đang ẩn thì không có kích thước. */
const visibleCart = () =>
  [...document.querySelectorAll('[data-gio-hang]')].find((cart) => {
    const { width, bottom, top } = cart.getBoundingClientRect();
    return width > 0 && bottom > 0 && top < window.innerHeight;
  });

/** Ảnh món thu tròn lại rồi bay vào giỏ, giỏ nảy nhẹ một cái. Máy bật giảm chuyển động thì không bay. */
export async function flyToCart(picture: Element | null | undefined) {
  const cart = visibleCart();
  if (!cart || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  if (picture) {
    const from = picture.getBoundingClientRect();
    const to = cart.getBoundingClientRect();
    const left = from.x + from.width / 2 - SIZE / 2;
    const top = Math.min(
      window.innerHeight - SIZE,
      Math.max(8, from.y + from.height / 2 - SIZE / 2)
    );
    const x = to.x + to.width / 2 - SIZE / 2 - left;
    const y = to.y + to.height / 2 - SIZE / 2 - top;

    const ghost = document.createElement('div');
    ghost.className = 'anh-bay';
    ghost.setAttribute('aria-hidden', 'true');
    ghost.style.left = `${left}px`;
    ghost.style.top = `${top}px`;
    const copy = picture.cloneNode(true) as Element;
    copy.removeAttribute('class');
    ghost.append(copy);
    document.body.append(ghost);
    await ghost
      .animate(
        [
          { transform: 'scale(1.5)', borderRadius: '10px' },
          { transform: 'scale(1)', borderRadius: '50%', offset: 0.3 },
          {
            transform: `translate(${x * 0.6}px, ${y * 0.8 - 50}px) scale(0.7)`,
            borderRadius: '50%',
            offset: 0.7,
          },
          {
            transform: `translate(${x}px, ${y}px) scale(0.2)`,
            borderRadius: '50%',
            opacity: 0.5,
          },
        ],
        { duration: 900, easing: 'ease-in-out' }
      )
      .finished.catch(() => undefined);
    ghost.remove();
  }
  cart.animate(
    [
      { transform: 'scale(1)' },
      { transform: 'scale(1.25)' },
      { transform: 'scale(1)' },
    ],
    300
  );
}
