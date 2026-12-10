import useFetch from '../../hooks/useFetch';
import { getFaqs } from '../../api/publicApi';
import PageBanner from '../../components/public/PageBanner';
import FaqAccordion from '../../components/public/FaqAccordion';
import { Loader, ErrorMessage, EmptyState } from '../../components/public/StatusViews';

export default function FaqPage() {
    const { data: faqs, loading, error } = useFetch(getFaqs, []);

    return (
        <div>
            <PageBanner
                eyebrow="Helpful Answers"
                title="Frequently Asked Questions"
                subtitle="Quick answers about rooms, halls, dining and your stay."
                image="/images/hotel/pool-view.jpg"
            />

            <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
                {loading && <Loader />}
                {!loading && error && <ErrorMessage message={error} />}
                {!loading && !error && faqs && faqs.length === 0 && <EmptyState message="No FAQs yet." />}
                {!loading && !error && faqs && faqs.length > 0 && <FaqAccordion items={faqs} />}
            </section>
        </div>
    );
}