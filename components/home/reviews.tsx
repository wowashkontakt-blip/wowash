import { ReviewReel } from "@/components/home/review-reel";
import { isGoogleReview, opinionCountLabel } from "@/lib/reviews";
import { readStoredReviews, reviewSummary } from "@/lib/reviews-store";

export async function Reviews() {
  const reviews = await readStoredReviews();
  const summary = reviewSummary(reviews);
  const fromGoogle = reviews.length > 0 && reviews.every((item) => isGoogleReview(item.id));
  return (
    <section id="opinie" className="bg-white">
      <div className="brand-line h-0.5" aria-hidden />
      <div className="mx-auto w-full max-w-6xl px-4 py-10 lg:px-6 lg:py-14">
        <p className="eyebrow">Opinie</p>
        <h2 className="mt-2 max-w-3xl text-[1.7rem] leading-tight lg:text-[2rem]">
          Co mówią nasi klienci z Konina i okolic?
        </h2>
        <p className="mt-3 text-sm text-muted lg:text-base">
          <span className="font-semibold text-[#071428]">
            {summary.ratingValue} na 5
          </span>{" "}
          · {opinionCountLabel(summary.count)}
          {fromGoogle ? ` w ${summary.source}` : ""}.
        </p>
        <ReviewReel reviews={reviews} summary={summary} />
        <a
          href={summary.href}
          className="mx-auto mt-4 flex min-h-11 w-fit items-center text-sm font-semibold text-[#1e3a8a] underline-offset-4 hover:underline"
          rel="noopener noreferrer"
          target="_blank"
        >
          Wszystkie opinie w Google
        </a>
      </div>
    </section>
  );
}
