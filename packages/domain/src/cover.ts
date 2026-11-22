/** YES24 표지 주소(https://image.yes24.com/goods/번호/L)에서 상품 페이지 주소를 만든다. 아니면 null. */
export function yes24ProductUrl(coverUrl: string | null | undefined): string | null {
  const match = /^https:\/\/image\.yes24\.com\/goods\/(\d+)\//.exec(coverUrl ?? "");
  return match ? `https://www.yes24.com/product/goods/${match[1]}` : null;
}
