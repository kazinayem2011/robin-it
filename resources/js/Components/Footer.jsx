import React, { useEffect, useState } from 'react';
import { Link, usePage } from '@inertiajs/react';
import { Truck, ShieldCheck, PhoneCall, Cpu, Check } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import siteConfig from '../constants/siteConfig';
import { ROUTES } from '../constants/endpoints';
import { contactService } from '../services';
import useAppStore from '../store/useAppStore';
import { toast } from './Toast';
import ThemeToggle from './ThemeToggle';

/**
 * Render the optional closing note, turning markdown links such as
 * "[Software Store](https://softwarestore.dev/)" or bare http(s) URLs into
 * external anchor tags while keeping plain-text notes untouched.
 */
const renderFooterNote = (note) =>
    note
        .split(/(\[[^\]]+\]\(https?:\/\/[^\s)]+\)|https?:\/\/[^\s]+)/g)
        .map((part, index) => {
            const mdLink = part.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);

            if (mdLink) {
                return (
                    <a
                        key={index}
                        href={mdLink[2]}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="footer-note-link"
                    >
                        {mdLink[1]}
                    </a>
                );
            }

            if (!/^https?:\/\//i.test(part)) {
                return part;
            }

            const match = part.match(/^(https?:\/\/[^\s]+?)([.,;:!?)]*)$/);
            const href = match ? match[1] : part;
            const trailing = match ? match[2] : '';
            const label = href.replace(/^https?:\/\//i, '').replace(/\/+$/, '');

            return (
                <React.Fragment key={index}>
                    <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="footer-note-link"
                    >
                        {label}
                    </a>
                    {trailing}
                </React.Fragment>
            );
        });

/**
 * Reusable Site Footer Component (SSOT).
 * Encapsulates Trust Badges, 5-Column Navigation Links, Newsletter Signup, and Payment/Copyright Bar.
 */
export const Footer = () => {
    // Counted from the branches that exist rather than a number written into
    // the markup, which had drifted to claiming "15+" against four.
    const showroomCount = usePage().props?.showroom_count ?? 0;

    /*
     * Read off the same tree the header's category bar is built from, which
     * the store has already fetched for it.
     *
     * These were five links typed by hand, and every one of them pointed at a
     * category the shop does not have — "laptops" for "laptop", and a "gaming"
     * that never existed — so the whole column had been landing on an empty
     * grid. The tree only contains categories that exist and hold stock, so a
     * link built from it cannot go nowhere.
     */
    const popularCategories = useAppStore((state) => state.categories).slice(
        0,
        5,
    );
    const fetchCategories = useAppStore((state) => state.fetchCategories);

    // The header asks for the same tree and the store lets only the first
    // caller through, so this costs nothing where both are on the page — and
    // covers the footer on any layout that does not carry a header.
    useEffect(() => {
        fetchCategories();
    }, [fetchCategories]);

    /*
     * This box was a form whose only handler was preventDefault, so an address
     * typed into it went nowhere and the visitor got no sign either way.
     */
    const [email, setEmail] = useState('');
    const [joining, setJoining] = useState(false);
    const [joined, setJoined] = useState(false);

    const subscribe = async (e) => {
        e.preventDefault();

        if (!email.trim()) return;

        setJoining(true);
        try {
            const data = await contactService.subscribe(email.trim(), 'footer');
            setJoined(true);
            setEmail('');
            toast.success(data?.message || "You're on the list.", 'Subscribed');
        } catch (error) {
            toast.error(
                error?.message || 'That did not go through. Please try again.',
                'Not subscribed',
            );
        } finally {
            setJoining(false);
        }
    };

    return (
        <footer className="site-master-footer">
            {/* 4 Pillar Trust Badges Row */}
            <div className="footer-support-bar">
                <div className="container footer-support-grid">
                    <div className="support-card-item">
                        <div className="support-icon-circle">
                            <Truck size={24} />
                        </div>
                        <div className="support-info">
                            <strong>Fast Express Delivery</strong>
                            <span>Across All 64 Districts</span>
                        </div>
                    </div>
                    <div className="support-card-item">
                        <div className="support-icon-circle">
                            <ShieldCheck size={24} />
                        </div>
                        <div className="support-info">
                            <strong>100% Genuine Products</strong>
                            <span>Official Brand Warranty</span>
                        </div>
                    </div>
                    <div className="support-card-item">
                        <div className="support-icon-circle">
                            <PhoneCall size={24} />
                        </div>
                        <div className="support-info">
                            <strong>Technical Support</strong>
                            <span>Expert Buying Assistance</span>
                        </div>
                    </div>
                    <div className="support-card-item">
                        <div className="support-icon-circle">
                            <Cpu size={24} />
                        </div>
                        <div className="support-info">
                            <strong>Expert PC Assembly</strong>
                            <span>Free Cable Management & Testing</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* 5 Column Main Footer Links */}
            <div className="container footer-main-body">
                <div className="footer-nav-col">
                    <div className="footer-brand-header">
                        <BrandLogo variant="footer" />
                    </div>
                    <p className="footer-about-text">
                        {siteConfig.name} is Bangladesh's premier technology
                        marketplace for custom gaming PCs, high-end laptops,
                        genuine computer components, OLED monitors, and
                        accessories.
                    </p>
                    <div className="footer-contact-details">
                        <p>
                            <strong>Head Office:</strong>{' '}
                            {siteConfig.headOffice}
                        </p>
                        <p>
                            <strong>Email:</strong> {siteConfig.salesEmail}
                        </p>
                        <p>
                            <strong>Service Center:</strong>{' '}
                            {siteConfig.serviceCenter}
                        </p>
                    </div>
                </div>

                <div className="footer-nav-col">
                    <h5>Customer Service</h5>
                    <ul>
                        <li>
                            <Link href={ROUTES.TRACK}>Track Your Order</Link>
                        </li>
                        <li>
                            <Link href={ROUTES.WARRANTY}>
                                Warranty Policy & Claims
                            </Link>
                        </li>
                        {/*
                         * These four all pointed at /support whatever they
                         * said, so "7 Days Return & Refund" landed on a
                         * general help page. They go where their labels
                         * promise now. The EMI link is gone rather than
                         * pointed somewhere near enough — there is no page
                         * about it yet, and one can be written under Pages.
                         */}
                        <li>
                            <Link href={ROUTES.RETURN_POLICY}>
                                7 Days Return & Refund
                            </Link>
                        </li>
                        <li>
                            <Link href={ROUTES.CONTACT}>Contact Us</Link>
                        </li>
                        <li>
                            <Link href={ROUTES.SUPPORT}>Help & Support</Link>
                        </li>
                        <li>
                            <Link href={ROUTES.CONTACT}>
                                Submit Feedback / Complaint
                            </Link>
                        </li>
                    </ul>
                </div>

                <div className="footer-nav-col">
                    <h5>Popular Categories</h5>
                    <ul>
                        {popularCategories.map((category) => (
                            <li key={category.slug}>
                                <Link
                                    href={ROUTES.SHOP_CATEGORY(category.slug)}
                                >
                                    {category.name}
                                </Link>
                            </li>
                        ))}
                        <li>
                            <Link href={ROUTES.PC_BUILDER}>
                                Interactive PC Builder
                            </Link>
                        </li>
                    </ul>
                </div>

                <div className="footer-nav-col">
                    <h5>About {siteConfig.name}</h5>
                    <ul>
                        <li>
                            <Link href={ROUTES.ABOUT}>About Our Company</Link>
                        </li>
                        <li>
                            <Link href={ROUTES.STORES}>
                                Showrooms &amp; Outlets
                                {showroomCount > 0 && ` (${showroomCount})`}
                            </Link>
                        </li>
                        <li>
                            <Link href={ROUTES.CONTACT}>Careers & Join Us</Link>
                        </li>
                        <li>
                            <Link href={ROUTES.BLOGS}>
                                Tech Journal & Buying Guides
                            </Link>
                        </li>
                        <li>
                            <Link href={ROUTES.PRIVACY}>Privacy Policy</Link>
                        </li>
                        <li>
                            <Link href={ROUTES.TERMS}>Terms & Conditions</Link>
                        </li>
                        <li>
                            <Link href={ROUTES.RETURN_POLICY}>
                                Returns & Refunds
                            </Link>
                        </li>
                    </ul>
                </div>

                <div className="footer-nav-col newsletter-col">
                    <h5>Stay In The Loop</h5>
                    <p>
                        Subscribe for exclusive flash drops, price reductions,
                        and weekly tech giveaways.
                    </p>
                    {joined ? (
                        <p className="footer-newsletter-done">
                            <Check size={15} /> You're on the list.
                        </p>
                    ) : (
                        <form
                            className="footer-newsletter-form"
                            onSubmit={subscribe}
                            noValidate
                        >
                            <input
                                type="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="Your email address..."
                                aria-label="Your email address"
                            />
                            <button
                                type="submit"
                                className="btn btn-primary"
                                disabled={joining}
                            >
                                {joining ? 'Joining…' : 'Subscribe'}
                            </button>
                        </form>
                    )}
                    <div className="security-verified-box">
                        <span className="verified-badge">
                            <ShieldCheck size={14} /> 256-Bit SSL Encrypted &
                            Verified
                        </span>
                    </div>
                </div>
            </div>

            {/* Bottom Bar: Copyright */}
            <div className="footer-bottom-bar">
                <div className="container footer-bottom-inner">
                    {/*
                     * The closing note is the shop's own line rather than
                     * boilerplate, so it comes from Site Settings — and an
                     * admin who clears it gets the sentence dropped, not the
                     * default put back.
                     */}
                    <p className="copyright-text">
                        &copy; {new Date().getFullYear()} {siteConfig.legalName}
                        . All Rights Reserved.
                        {siteConfig.footerNote ? (
                            <> {renderFooterNote(siteConfig.footerNote)}</>
                        ) : null}
                    </p>

                    {/*
                     * The theme, again, and this is the copy that is always
                     * reachable: the top bar's is hidden below 768px and
                     * disappears with the announcement, whereas the footer is
                     * on every page at every width. Same dark strip, so the
                     * same control fits without restyling.
                     */}
                    <ThemeToggle variant="bar" />
                </div>
            </div>
        </footer>
    );
};

export default Footer;
