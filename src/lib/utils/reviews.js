/**
 * Reviews by users who deleted their account are never shown. The API gives no flag for them, only the
 * placeholder name ("Deleted", or "Deleted u." where names are shortened), so they are recognised by it.
 * Better done by the backend (leave them out of /reviews/recent and /astrologers/:id/reviews); this keeps
 * them off the site until then.
 */
const DELETED_USER = /^deleted(\s+u(ser)?\.?)?$/i;

export const isDeletedUserReview = (r) => DELETED_USER.test(String(r?.user ?? "").trim());

/** A list without deleted users' reviews. */
export const withoutDeletedUsers = (reviews = []) => reviews.filter((r) => !isDeletedUserReview(r));

/** A page of reviews ({ items, total, ... }) without deleted users' reviews. Only the cards go: counts are kept. */
export function pageWithoutDeletedUsers(page) {
  if (!page?.items) return page;
  return { ...page, items: withoutDeletedUsers(page.items) };
}
