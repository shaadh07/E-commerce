"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Pencil, Star } from "lucide-react";
import { supabase } from "@/lib/supabase";
import ReviewSignIn from "@/app/components/auth/ReviewSignIn";

type ProductReview = {
  id: number;
  product_id: number;
  user_id: string;
  rating: number;
  review_text: string;
  created_at: string;
};

type ProductReviewsProps = {
  productId: number;
};

export default function ProductReviews({
  productId,
}: ProductReviewsProps) {
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [rating, setRating] = useState(0);
  const [reviewText, setReviewText] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadReviews = useCallback(async () => {
    const { data, error: reviewError } = await supabase
      .from("product_reviews")
      .select("id, product_id, user_id, rating, review_text, created_at")
      .eq("product_id", productId)
      .order("created_at", { ascending: false });

    if (reviewError) {
      console.error("Unable to load product reviews:", reviewError.message);
      setError("Reviews could not be loaded. Please try again.");
      setReviews([]);
      setLoading(false);
      return;
    }

    setReviews((data ?? []) as ProductReview[]);
    setLoading(false);
  }, [productId]);

  useEffect(() => {
    let active = true;

    const loadUser = async () => {
      const { data, error: authError } = await supabase.auth.getUser();

      if (!active) return;

      if (authError) {
        setUserId(null);
        return;
      }

      setUserId(data.user?.id ?? null);
    };

    const timer = setTimeout(() => {
      if (!active) return;

      void loadUser();
      void loadReviews();
    }, 0);

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) {
        setUserId(session?.user.id ?? null);
      }
    });

    return () => {
      active = false;
      clearTimeout(timer);
      subscription.unsubscribe();
    };
  }, [loadReviews]);

  const myReview = reviews.find((review) => review.user_id === userId);

  const averageRating =
    reviews.length > 0
      ? reviews.reduce((total, review) => total + review.rating, 0) /
        reviews.length
      : 0;

  const ratingBreakdown = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: reviews.filter((review) => review.rating === star).length,
  }));

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!userId) {
      setError("Please sign in before submitting a review.");
      return;
    }

    if (rating < 1 || rating > 5) {
      setError("Please select a star rating before submitting.");
      return;
    }

    const cleanReview = reviewText.trim();

    if (cleanReview.length < 3 || cleanReview.length > 2000) {
      setError("Your review must contain between 3 and 2,000 characters.");
      return;
    }

    setSubmitting(true);

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user) {
        setUserId(null);
        throw new Error("Your session has expired. Please sign in again.");
      }

      const currentUserId = authData.user.id;

      const { error: saveError } = await supabase
        .from("product_reviews")
        .upsert(
          {
            product_id: productId,
            user_id: currentUserId,
            rating,
            review_text: cleanReview,
          },
          {
            onConflict: "product_id,user_id",
          },
        );

      if (saveError) {
        if (saveError.code === "42501") {
          throw new Error(
            "You are not permitted to save this review. Please sign in again.",
          );
        }

        if (saveError.code === "23505") {
          throw new Error(
            "You have already reviewed this product. Please try editing your review.",
          );
        }

        console.error("Unable to save review:", saveError.message);
        throw new Error("Your review could not be saved. Please try again.");
      }

      setMessage(
        myReview
          ? "Your review has been updated."
          : "Thank you for your review!",
      );

      await loadReviews();
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      aria-labelledby="product-reviews-heading"
      className="mt-14 border-t border-[#E5DED4] pt-10 sm:mt-20 sm:pt-14"
    >
      <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#B89152]">
            Customer feedback
          </p>

          <h2
            id="product-reviews-heading"
            className="mt-3 font-serif text-3xl text-[#111111]"
          >
            Ratings &amp; Reviews
          </h2>

          <div className="mt-5 flex items-center gap-3">
            <span className="text-4xl font-medium text-[#111111]">
              {reviews.length > 0 ? averageRating.toFixed(1) : "—"}
            </span>

            <div>
              <div
                className="flex gap-0.5 text-[#B89152]"
                aria-label={
                  reviews.length > 0
                    ? `Average rating ${averageRating.toFixed(1)} out of 5`
                    : "No ratings yet"
                }
              >
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    size={15}
                    className={
                      star <= Math.round(averageRating)
                        ? "fill-[#B89152] text-[#B89152]"
                        : "text-[#D9D3CB]"
                    }
                  />
                ))}
              </div>

              <p className="mt-1 text-xs text-[#6B665F]">
                {reviews.length} {reviews.length === 1 ? "review" : "reviews"}
              </p>
            </div>
          </div>

          {/* Rating breakdown */}
          <div className="mt-6 space-y-3">
            {ratingBreakdown.map(({ star, count }) => (
              <div key={star} className="flex items-center gap-3">
                <span className="w-12 shrink-0 text-xs text-[#6B665F]">
                  {star} star{star !== 1 ? "s" : ""}
                </span>

                <div
                  className="h-2 flex-1 overflow-hidden rounded-full bg-[#F0ECE6]"
                  role="progressbar"
                  aria-label={`${star}-star reviews`}
                  aria-valuemin={0}
                  aria-valuemax={reviews.length}
                  aria-valuenow={count}
                >
                  <div
                    className="h-full rounded-full bg-[#B89152] transition-all"
                    style={{
                      width:
                        reviews.length > 0
                          ? `${(count / reviews.length) * 100}%`
                          : "0%",
                    }}
                  />
                </div>

                <span className="w-6 text-right text-xs text-[#6B665F]">
                  {count}
                </span>
              </div>
            ))}
          </div>

          <p className="mt-5 max-w-sm text-sm leading-6 text-[#6B665F]">
            Share your experience with this product and help other customers
            make their choice.
          </p>

          <div className="mt-8 border-t border-[#E5DED4] pt-6">
            <h3 className="text-sm font-semibold text-[#111111]">
              Write a review
            </h3>

            {userId ? (
              <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                <fieldset disabled={submitting}>
                  <legend className="mb-2 text-xs text-[#6B665F]">
                    Your rating
                  </legend>

                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => {
                          setRating(star);
                          setError("");
                        }}
                        aria-label={`Rate ${star} out of 5 stars`}
                        aria-pressed={rating === star}
                        className="rounded-sm p-1 transition hover:scale-110 focus:outline-none focus:ring-2 focus:ring-[#B89152]"
                      >
                        <Star
                          size={25}
                          className={
                            star <= rating
                              ? "fill-[#B89152] text-[#B89152]"
                              : "text-[#D9D3CB]"
                          }
                        />
                      </button>
                    ))}
                  </div>
                </fieldset>

                <div>
                  <label
                    htmlFor="product-review-text"
                    className="mb-2 block text-xs font-medium text-[#211E1A]"
                  >
                    Your review
                  </label>

                  <textarea
                    id="product-review-text"
                    value={reviewText}
                    onChange={(event) => setReviewText(event.target.value)}
                    minLength={3}
                    maxLength={2000}
                    rows={5}
                    required
                    disabled={submitting}
                    placeholder="What did you think about this product?"
                    className="w-full resize-y rounded-md border border-[#E5DED4] bg-white px-3 py-3 text-sm text-[#211E1A] outline-none transition placeholder:text-[#9A938A] focus:border-[#B89152] disabled:bg-[#F5F3F0]"
                  />

                  <p className="mt-1 text-right text-[11px] text-[#827B72]">
                    {reviewText.length}/2000
                  </p>
                </div>

                {error && (
                  <p
                    role="alert"
                    className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
                  >
                    {error}
                  </p>
                )}

                {message && (
                  <p
                    role="status"
                    className="rounded-md border border-green-200 bg-green-50 px-3 py-2 text-xs text-green-800"
                  >
                    {message}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex min-h-11 items-center justify-center gap-2 rounded-md border border-[#111111] bg-[#111111] px-5 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-white transition hover:border-[#B89152] hover:bg-[#FDE6B3] hover:text-[#111111] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {myReview && <Pencil size={14} />}
                  {submitting
                    ? "Saving..."
                    : myReview
                      ? "Update review"
                      : "Submit review"}
                </button>
              </form>
            ) : (
              <div className="mt-3">
                <p className="mb-4 text-sm leading-6 text-[#6B665F]">
                  Sign in to share your rating and review of this product.
                </p>
                <ReviewSignIn />
              </div>
            )}
          </div>
        </div>

        <div>
          <h3 className="border-b border-[#E5DED4] pb-4 text-sm font-semibold uppercase tracking-[0.12em] text-[#111111]">
            Customer reviews
          </h3>

          {loading ? (
            <div className="space-y-4 py-6" aria-label="Loading reviews">
              <div className="h-4 w-32 animate-pulse bg-[#F3F0EB]" />
              <div className="h-20 animate-pulse bg-[#F3F0EB]" />
              <div className="h-20 animate-pulse bg-[#F3F0EB]" />
            </div>
          ) : error && reviews.length === 0 ? (
            <p className="py-6 text-sm text-[#6B665F]">{error}</p>
          ) : reviews.length === 0 ? (
            <div className="py-8">
              <p className="text-sm font-medium text-[#211E1A]">
                No reviews yet
              </p>
              <p className="mt-2 text-sm leading-6 text-[#6B665F]">
                Be the first to share your experience with this product.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#E5DED4]">
              {reviews.map((review) => (
                <article key={review.id} className="py-6 first:pt-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div
                      className="flex gap-0.5 text-[#B89152]"
                      aria-label={`${review.rating} out of 5 stars`}
                    >
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          size={14}
                          className={
                            star <= review.rating
                              ? "fill-[#B89152] text-[#B89152]"
                              : "text-[#D9D3CB]"
                          }
                        />
                      ))}
                    </div>

                    <time
                      dateTime={review.created_at}
                      className="text-[11px] text-[#827B72]"
                    >
                      {new Date(review.created_at).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </time>
                  </div>

                  <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-[#514A42]">
                    {review.review_text}
                  </p>

                  {review.user_id === userId && (
                    <p className="mt-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#B89152]">
                      Your review
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}