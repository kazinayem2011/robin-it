import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { setSiteSettings } from '../../constants/siteConfig';

vi.mock('@inertiajs/react', () => ({
    Link: ({ children, href, ...rest }) => (
        <a href={href} {...rest}>
            {children}
        </a>
    ),
    usePage: () => ({ props: { showroom_count: 2 } }),
}));

vi.mock('../../store/useAppStore', () => ({
    default: (selector) =>
        selector({
            categories: [],
            fetchCategories: vi.fn(),
        }),
}));

vi.mock('../ThemeToggle', () => ({
    default: () => <button type="button">Theme</button>,
}));

const { Footer } = await import('../Footer');

describe('Footer closing note', () => {
    beforeEach(() => {
        setSiteSettings({
            site_legal_name: 'Robins Computer',
            footer_note:
                'Built by [Software Store](https://softwarestore.dev/)',
        });
    });

    it('renders "Built by Software Store" with Software Store as an external link', () => {
        render(<Footer />);

        const link = screen.getByRole('link', { name: 'Software Store' });

        expect(link).toHaveAttribute('href', 'https://softwarestore.dev/');
        expect(link).toHaveAttribute('target', '_blank');
        expect(link).toHaveAttribute('rel', 'noopener noreferrer');
        expect(link.parentElement).toHaveTextContent(/Built by Software Store/);
    });

    it('keeps plain-text notes as plain text', () => {
        setSiteSettings({ footer_note: 'Assembled in Dhaka since 2009.' });

        render(<Footer />);

        expect(
            screen.getByText(/Assembled in Dhaka since 2009\./),
        ).toBeInTheDocument();
        expect(
            screen.queryByRole('link', { name: /Software Store/i }),
        ).not.toBeInTheDocument();
    });

    it('omits the note when cleared', () => {
        setSiteSettings({ footer_note: '' });

        render(<Footer />);

        expect(
            screen.queryByRole('link', { name: /Software Store/i }),
        ).not.toBeInTheDocument();
    });
});
