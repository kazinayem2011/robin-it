import React, { useEffect, useRef, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { useFormik } from 'formik';
import AdminLayout from '../../Layouts/AdminLayout';
import Button from '../../Components/Button';
import FormInput from '../../Components/FormInput';
import Select from '../../Components/Select';
import Checkbox from '../../Components/Checkbox';
import Tabs from '../../Components/Tabs';
import { toast } from '../../Components/Toast';
import { adminService, uploadService } from '../../services';
import { adminSettingsSchema } from '../../validations';
import {
    Save,
    Bell,
    Truck,
    Mail,
    Globe,
    Upload,
    Search,
    Send,
    Percent,
    MessageSquare,
} from 'lucide-react';

const TABS = ['general', 'shipping', 'tax', 'email', 'sms', 'seo', 'ticker'];

/**
 * The tab lives in the URL so a refresh (or a shared link) reopens the same one
 * instead of snapping back to General.
 *
 * Module scope, not the component body: the popstate effect below calls it, and
 * a function redefined on every render is a dependency that changes on every
 * render.
 */
const tabFromUrl = () => {
    if (typeof window === 'undefined') return 'general';
    const tab = new URLSearchParams(window.location.search).get('tab');
    return TABS.includes(tab) ? tab : 'general';
};

export default function AdminSettings({
    settings = [],
    mailPasswordSet = false,
    smsSecretsSet = {},
    smsEvents = [],
    smsProviders = [],
}) {
    const [activeTab, setActiveTab] = useState(tabFromUrl);

    const selectTab = (key) => {
        setActiveTab(key);
        const url = new URL(window.location.href);
        url.searchParams.set('tab', key);
        /*
         * The existing state is carried over, not replaced with an empty
         * object.
         *
         * Inertia keeps `page`, `scrollRegions` and `documentScrollPosition`
         * in history state, and passing {} threw all three away. The visible
         * effect was that leaving this screen landed you at whatever height
         * you had scrolled to on it — Inertia had nothing left to reset — and
         * the next navigation sometimes failed to register at all.
         *
         * replaceState is still right here: the back button should mean the
         * previous page rather than the previous tab, and this avoids a round
         * trip. Only the state argument was wrong.
         */
        window.history.replaceState(window.history.state, '', url);
    };

    // Someone using back/forward should land on the tab that URL names.
    useEffect(() => {
        const onPop = () => setActiveTab(tabFromUrl());
        window.addEventListener('popstate', onPop);
        return () => window.removeEventListener('popstate', onPop);
    }, []);
    const [uploadingLogo, setUploadingLogo] = useState(false);
    const [uploadingLogoDark, setUploadingLogoDark] = useState(false);
    const logoInputRef = useRef(null);
    const logoDarkInputRef = useRef(null);
    const [uploadingOg, setUploadingOg] = useState(false);
    const ogInputRef = useRef(null);
    const [testEmail, setTestEmail] = useState('');
    const [sendingTest, setSendingTest] = useState(false);

    const handleSendTest = async () => {
        setSendingTest(true);
        try {
            const res = await adminService.sendTestEmail(testEmail);
            toast.success(
                res?.message || `Test email sent to ${testEmail}.`,
                'SMTP Working',
            );
        } catch (err) {
            // Surface the real SMTP error — "authentication failed",
            // "connection refused" — rather than a generic message.
            toast.error(
                err?.message || 'Could not send the test email.',
                'SMTP Failed',
            );
        } finally {
            setSendingTest(false);
        }
    };

    // Map array of { key, value } to object
    const initialMap = {};
    settings.forEach((s) => {
        initialMap[s.key] = s.value;
    });

    /*
     * A message the shop has never touched takes the default the server sent,
     * not "off" — otherwise opening this tab once and saving would silently
     * switch off the order confirmation nobody had asked to change.
     */
    const smsToggleValues = {};
    smsEvents.forEach((event) => {
        smsToggleValues[event.key] =
            initialMap[event.key] === undefined || initialMap[event.key] === ''
                ? Boolean(event.default)
                : initialMap[event.key] === '1';
    });

    const formik = useFormik({
        initialValues: {
            ...smsToggleValues,
            site_name: initialMap.site_name || 'Robins Computer',

            /*
             * VAT. Off unless the shop turns it on, because switching it on
             * changes what customers are charged.
             *
             * vat_inclusive decides the arithmetic rather than the wording:
             * whether the prices already contain the tax, or it is added at
             * checkout. It defaults to inclusive, which is the usual
             * arrangement in Bangladeshi retail.
             */
            vat_enabled: initialMap.vat_enabled === '1',
            vat_rate: initialMap.vat_rate || '15',
            vat_number: initialMap.vat_number || '',
            vat_inclusive: initialMap.vat_inclusive !== '0',
            site_tagline: initialMap.site_tagline || 'The Store of Technology',
            site_logo: initialMap.site_logo || '/images/logo.png',
            // Blank is the normal case: an empty box means "use the twin
            // the shop draws automatically", not "show nothing".
            site_logo_dark: initialMap.site_logo_dark || '',
            meta_title: initialMap.meta_title || '',
            meta_description: initialMap.meta_description || '',
            meta_keywords: initialMap.meta_keywords || '',
            og_image: initialMap.og_image || '',
            google_analytics_id: initialMap.google_analytics_id || '',
            google_site_verification: initialMap.google_site_verification || '',
            site_address:
                initialMap.site_address ||
                'Shop #301-304, Level 3, IDB Bhaban, Agargaon, Dhaka',
            site_legal_name:
                initialMap.site_legal_name ||
                'Robins Computer & Technology Ltd',
            /*
             * hotline_number, not site_hotline: the header and footer read the
             * former, so edits to the latter changed nothing anyone could see.
             * The old key is carried over as the starting value for an install
             * that only has that one.
             */
            hotline_number:
                initialMap.hotline_number || initialMap.site_hotline || '16789',
            hotline_hours:
                initialMap.hotline_hours || '9:00 AM - 8:00 PM (Everyday)',
            support_email:
                initialMap.support_email || 'support@robinscomputer.com',
            sales_email:
                initialMap.sales_email || 'sales@robinscomputer.com.bd',
            service_center_address:
                initialMap.service_center_address ||
                'Multiplan Center, Dhaka-1205',
            /*
             * ?? not ||, because '' is a real answer here: an admin who clears
             * the note wants it gone, and || would put the default straight
             * back every time the page loaded.
             */
            footer_note:
                initialMap.footer_note ??
                'Built by [Software Store](https://softwarestore.dev/)',
            announcement_text:
                initialMap.announcement_text ||
                '⚡ Ramadan Tech Fest: Up to 15% Instant Discount on All Genuine Builds! Cash on Delivery Nationwide.',
            announcement_active: initialMap.announcement_active !== '0',
            announcement_home: initialMap.announcement_home !== '0',
            // On unless switched off; the dropdown off unless switched on.
            header_hot_searches: initialMap.header_hot_searches !== '0',
            header_search_scope: initialMap.header_search_scope === '1',
            announcement_badge: initialMap.announcement_badge || 'LIVE OFFER',
            shipping_inside_dhaka: Number(
                initialMap.shipping_inside_dhaka || 60,
            ),
            shipping_outside_dhaka: Number(
                initialMap.shipping_outside_dhaka || 120,
            ),
            free_shipping_threshold: Number(
                initialMap.free_shipping_threshold || 50000,
            ),
            mail_mailer: initialMap.mail_mailer || 'smtp',
            sms_enabled: initialMap.sms_enabled === '1',
            /*
             * Which gateway sends. It used to be inferred from whichever
             * credential happened to be filled in, which reads fine until a
             * shop switches: the old provider's fields are still saved and
             * nothing says which set is live.
             */
            sms_provider:
                initialMap.sms_provider ||
                (smsSecretsSet.sms_token ? 'greenweb' : 'custom'),
            // Never arrives from the server; blank means "keep what is saved".
            sms_token: '',
            sms_url: initialMap.sms_url || '',
            sms_api_key: '',
            sms_sender_id: initialMap.sms_sender_id || '',
            mail_host: initialMap.mail_host || 'smtp.mailtrap.io',
            mail_port: Number(initialMap.mail_port || 2525),
            mail_username: initialMap.mail_username || '',
            mail_password: initialMap.mail_password || '',
            mail_encryption: initialMap.mail_encryption || 'tls',
            mail_from_address:
                initialMap.mail_from_address || 'noreply@robinscomputer.com',
            mail_from_name: initialMap.mail_from_name || 'Robins Computer',
        },
        validationSchema: adminSettingsSchema,
        enableReinitialize: true,
        onSubmit: async (values, { setSubmitting }) => {
            try {
                const res = await adminService.updateSettings(values);

                /*
                 * What was saved, rather than two of the seven tabs.
                 *
                 * This said "Site settings and Email SMTP configuration saved"
                 * whichever tab you were on — so saving the SMS provider, or a
                 * VAT rate, or the ticker, told you about SMTP. One save does
                 * write every tab, so it was not false, but naming two of them
                 * and omitting SMS, shipping, VAT, SEO and the ticker reads as
                 * though the others were left behind.
                 *
                 * The server already says it plainly, and the test-email button
                 * beside this already prefers the server's own words.
                 */
                toast.success(res?.message || 'Settings saved.');
                router.reload({ only: ['settings'] });
            } catch (err) {
                toast.error(err?.message || 'Failed to update settings.');
            } finally {
                setSubmitting(false);
            }
        },
    });

    const handleOgUpload = async (event) => {
        const file = event.target.files?.[0];
        if (!file) return;

        setUploadingOg(true);
        try {
            const { path } = await uploadService.uploadImage(file, 'brands');
            formik.setFieldValue('og_image', path);
            toast.success(
                'Share image uploaded. Save to apply it.',
                'Upload Complete',
            );
        } catch (err) {
            toast.error(
                err?.message || 'Could not upload that image.',
                'Upload Failed',
            );
        } finally {
            setUploadingOg(false);
            event.target.value = '';
        }
    };

    const handleLogoDarkUpload = async (event) => {
        const file = event.target.files?.[0];
        if (!file) return;

        setUploadingLogoDark(true);
        try {
            const { path } = await uploadService.uploadImage(file, 'brands');
            formik.setFieldValue('site_logo_dark', path);
            toast.success(
                'Dark-background logo uploaded. Save to apply it.',
                'Upload Complete',
            );
        } catch (err) {
            toast.error(
                err?.message || 'Could not upload that logo.',
                'Upload Failed',
            );
        } finally {
            setUploadingLogoDark(false);
            event.target.value = '';
        }
    };

    const handleLogoUpload = async (event) => {
        const file = event.target.files?.[0];
        if (!file) return;

        setUploadingLogo(true);
        try {
            const { path } = await uploadService.uploadImage(file, 'brands');
            formik.setFieldValue('site_logo', path);
            toast.success(
                'Logo uploaded. Save to apply it.',
                'Upload Complete',
            );
        } catch (err) {
            toast.error(
                err?.message || 'Could not upload that logo.',
                'Upload Failed',
            );
        } finally {
            setUploadingLogo(false);
            event.target.value = '';
        }
    };

    return (
        <AdminLayout
            title="Global Site &amp; Email Settings"
            subtitle="Configure Branding, Store Config, Email SMTP, and Header Announcement Tickers"
        >
            <Head title="Admin Settings" />

            <div className="admin-settings-layout">
                {/*
                 * Down the side rather than across the top. Seven tabs, one of
                 * them called "Announcement Ticker", either wrapped to a second
                 * row or scrolled out of sight; in a column they are all
                 * readable at once and the panel keeps its width.
                 */}
                <Tabs
                    tabs={[
                        {
                            key: 'general',
                            label: 'General & Branding',
                            icon: Globe,
                        },
                        {
                            key: 'shipping',
                            label: 'Shipping & Delivery',
                            icon: Truck,
                        },
                        {
                            key: 'tax',
                            label: 'VAT',
                            icon: Percent,
                        },
                        {
                            key: 'email',
                            label: 'Email & SMTP Config',
                            icon: Mail,
                        },
                        {
                            key: 'sms',
                            label: 'SMS',
                            icon: MessageSquare,
                        },
                        {
                            key: 'seo',
                            label: 'SEO & Social',
                            icon: Search,
                        },
                        {
                            key: 'ticker',
                            label: 'Header & Ticker',
                            icon: Bell,
                        },
                    ]}
                    activeTab={activeTab}
                    onChange={selectTab}
                    variant="enclosed"
                    orientation="vertical"
                />

                <form
                    onSubmit={formik.handleSubmit}
                    className="admin-settings-form"
                    noValidate
                >
                    {/* TAB 1: General & Branding */}
                    {activeTab === 'general' && (
                        <div className="admin-card">
                            <div className="admin-card-header">
                                <div className="admin-card-title-inline">
                                    <Globe
                                        size={18}
                                        className="admin-card-icon"
                                    />
                                    <h3 className="admin-card-title">
                                        Brand Identity &amp; Contacts
                                    </h3>
                                </div>
                            </div>
                            <div>
                                <div className="form-row-2col">
                                    <FormInput
                                        label="Platform / Brand Name"
                                        name="site_name"
                                        required
                                        formik={formik}
                                        placeholder="Robins Computer"
                                    />
                                    <FormInput
                                        label="Brand Tagline"
                                        name="site_tagline"
                                        formik={formik}
                                        placeholder="The Store of Technology"
                                    />
                                </div>

                                {/* Used across the site and in every outgoing
                                    email header. Emails need an absolute URL,
                                    which BrandDetails builds from APP_URL. */}
                                <div className="admin-image-field">
                                    <FormInput
                                        label="Brand Logo"
                                        name="site_logo"
                                        formik={formik}
                                        placeholder="/images/logo.png"
                                    />
                                    <div className="admin-image-field-actions">
                                        {formik.values.site_logo && (
                                            <img
                                                src={formik.values.site_logo}
                                                alt="Brand logo preview"
                                                className="admin-logo-preview"
                                            />
                                        )}
                                        <Button
                                            type="button"
                                            variant="secondary"
                                            icon={Upload}
                                            loading={uploadingLogo}
                                            disabled={uploadingLogo}
                                            onClick={() =>
                                                logoInputRef.current?.click()
                                            }
                                        >
                                            {uploadingLogo
                                                ? 'Uploading…'
                                                : 'Upload Logo'}
                                        </Button>
                                        <input
                                            ref={logoInputRef}
                                            type="file"
                                            accept="image/png,image/jpeg,image/webp"
                                            style={{ display: 'none' }}
                                            onChange={handleLogoUpload}
                                        />
                                    </div>
                                    <small className="admin-field-hint">
                                        Shown on the site and at the top of
                                        every email. A wide PNG with a
                                        transparent background works best —
                                        around 540&times;110.
                                    </small>
                                </div>

                                {/*
                                 * Optional, and usually left alone.
                                 *
                                 * A logo with dark lettering disappears on the
                                 * footer, down the side of this admin and in
                                 * the dark theme, so the shop draws itself a
                                 * copy with that lettering lifted to near-white
                                 * whenever the logo above is saved. This is
                                 * only for a shop that has a proper
                                 * dark-background mark from a designer — and if
                                 * one is set here, it wins.
                                 */}
                                <div className="admin-image-field">
                                    <FormInput
                                        label="Logo for dark backgrounds (optional)"
                                        name="site_logo_dark"
                                        formik={formik}
                                        placeholder="Leave blank to use the one drawn for you"
                                    />
                                    <div className="admin-image-field-actions">
                                        {formik.values.site_logo_dark && (
                                            <img
                                                src={
                                                    formik.values.site_logo_dark
                                                }
                                                alt="Dark-background logo preview"
                                                className="admin-logo-preview is-on-dark"
                                            />
                                        )}
                                        <Button
                                            type="button"
                                            variant="secondary"
                                            icon={Upload}
                                            loading={uploadingLogoDark}
                                            disabled={uploadingLogoDark}
                                            onClick={() =>
                                                logoDarkInputRef.current?.click()
                                            }
                                        >
                                            {uploadingLogoDark
                                                ? 'Uploading…'
                                                : 'Upload Dark Logo'}
                                        </Button>
                                        <input
                                            ref={logoDarkInputRef}
                                            type="file"
                                            accept="image/png,image/webp"
                                            style={{ display: 'none' }}
                                            onChange={handleLogoDarkUpload}
                                        />
                                    </div>
                                    <small className="admin-field-hint">
                                        Used on the footer, this sidebar and the
                                        dark theme. Leave it empty and the shop
                                        makes one from the logo above, lifting
                                        only the dark lettering and leaving the
                                        brand colours exactly as they are.
                                    </small>
                                </div>

                                <div className="admin-field-group">
                                    <FormInput
                                        label="Registered Legal Name"
                                        name="site_legal_name"
                                        formik={formik}
                                        placeholder="Robins Computer & Technology Ltd"
                                    />
                                    <small className="admin-field-hint">
                                        The registered company name, used in the
                                        footer copyright line. Leave off any
                                        trailing full stop — one is added.
                                    </small>
                                </div>

                                <div className="form-row-2col">
                                    <FormInput
                                        label="Official Hotline Phone"
                                        name="hotline_number"
                                        required
                                        formik={formik}
                                        placeholder="16789"
                                    />
                                    <FormInput
                                        label="Hotline Opening Hours"
                                        name="hotline_hours"
                                        formik={formik}
                                        placeholder="9:00 AM - 8:00 PM (Everyday)"
                                    />
                                </div>

                                <div className="form-row-2col">
                                    <FormInput
                                        label="Official Support Email"
                                        name="support_email"
                                        type="email"
                                        required
                                        formik={formik}
                                        placeholder="support@robinscomputer.com"
                                    />
                                    <FormInput
                                        label="Sales Email"
                                        name="sales_email"
                                        type="email"
                                        formik={formik}
                                        placeholder="sales@robinscomputer.com.bd"
                                    />
                                </div>

                                <FormInput
                                    label="Headquarters Physical Address"
                                    name="site_address"
                                    type="textarea"
                                    rows={2}
                                    formik={formik}
                                    placeholder="Shop #301-304, Level 3, IDB Bhaban, Agargaon, Dhaka"
                                />

                                <FormInput
                                    label="Service Centre Address"
                                    name="service_center_address"
                                    formik={formik}
                                    placeholder="Multiplan Center, Dhaka-1205"
                                />

                                <div className="admin-field-group">
                                    <FormInput
                                        label="Footer Closing Note"
                                        name="footer_note"
                                        formik={formik}
                                        placeholder="Built by [Software Store](https://softwarestore.dev/)"
                                    />
                                    <small className="admin-field-hint">
                                        Follows &ldquo;All Rights
                                        Reserved&rdquo; in the footer. Leave it
                                        empty to end the line there.
                                    </small>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* TAB 2: Shipping & Delivery */}
                    {activeTab === 'shipping' && (
                        <div className="admin-card">
                            <div className="admin-card-header">
                                <div className="admin-card-title-inline">
                                    <Truck
                                        size={18}
                                        className="admin-card-icon"
                                    />
                                    <h3 className="admin-card-title">
                                        Shipping Rates &amp; Delivery Policies
                                    </h3>
                                </div>
                            </div>
                            <div>
                                <div className="form-row-2col">
                                    <FormInput
                                        placeholder="e.g. 70"
                                        label="Delivery Inside Dhaka (৳ BDT)"
                                        name="shipping_inside_dhaka"
                                        type="number"
                                        required
                                        formik={formik}
                                    />
                                    <FormInput
                                        placeholder="e.g. 130"
                                        label="Delivery Outside Dhaka (৳ BDT)"
                                        name="shipping_outside_dhaka"
                                        type="number"
                                        required
                                        formik={formik}
                                    />
                                </div>

                                <FormInput
                                    label="Free Shipping Spend Threshold (৳ BDT)"
                                    name="free_shipping_threshold"
                                    type="number"
                                    formik={formik}
                                    placeholder="50000"
                                />
                            </div>
                        </div>
                    )}

                    {/* TAB 3: Email / SMTP Configuration */}
                    {activeTab === 'tax' && (
                        <div className="admin-card admin-card-no-margin">
                            <div className="admin-card-header">
                                <div className="admin-card-title-inline">
                                    <Percent
                                        size={18}
                                        className="admin-card-icon"
                                    />
                                    <h3 className="admin-card-title">VAT</h3>
                                </div>
                            </div>
                            <div>
                                <Checkbox
                                    name="vat_enabled"
                                    label="Charge VAT on orders"
                                    checked={formik.values.vat_enabled}
                                    onChange={formik.handleChange}
                                />
                                <span className="admin-field-hint">
                                    Off by default. Turning it on changes what
                                    customers are charged, so existing orders
                                    keep the rules they were placed under.
                                </span>

                                {formik.values.vat_enabled && (
                                    <>
                                        <div className="form-row-2col">
                                            <FormInput
                                                label="Rate (%)"
                                                name="vat_rate"
                                                type="number"
                                                required
                                                formik={formik}
                                                placeholder="15"
                                            />
                                            <FormInput
                                                label="VAT registration (BIN)"
                                                name="vat_number"
                                                formik={formik}
                                                placeholder="004123456-0101"
                                            />
                                        </div>

                                        <Checkbox
                                            name="vat_inclusive"
                                            label="Product prices already include VAT"
                                            checked={
                                                formik.values.vat_inclusive
                                            }
                                            onChange={formik.handleChange}
                                        />
                                        {/*
                                         * The setting that changes arithmetic
                                         * rather than wording, so it says what
                                         * each choice does to a real number.
                                         */}
                                        <span className="admin-field-hint">
                                            {formik.values.vat_inclusive
                                                ? `Inclusive — a ৳1,000 product stays ৳1,000 at checkout, of which ৳${(
                                                      1000 -
                                                      1000 /
                                                          (1 +
                                                              (Number(
                                                                  formik.values
                                                                      .vat_rate,
                                                              ) || 0) /
                                                                  100)
                                                  ).toFixed(
                                                      2,
                                                  )} is VAT the shop owes.`
                                                : `Exclusive — a ৳1,000 product becomes ৳${(
                                                      1000 *
                                                      (1 +
                                                          (Number(
                                                              formik.values
                                                                  .vat_rate,
                                                          ) || 0) /
                                                              100)
                                                  ).toFixed(
                                                      2,
                                                  )} at checkout, with the VAT added on top.`}
                                        </span>

                                        <span className="admin-field-hint">
                                            VAT is charged on goods after any
                                            discount, and not on delivery — that
                                            fee is collected for the courier.
                                        </span>
                                    </>
                                )}
                            </div>
                        </div>
                    )}

                    {activeTab === 'email' && (
                        <div className="admin-card">
                            <div className="admin-card-header">
                                <div className="admin-card-title-inline">
                                    <Mail
                                        size={18}
                                        className="admin-card-icon"
                                    />
                                    <h3 className="admin-card-title">
                                        Email &amp; SMTP Configuration
                                    </h3>
                                </div>
                            </div>
                            <div>
                                <div className="form-row-2col">
                                    <Select
                                        label="Mail Driver"
                                        name="mail_mailer"
                                        formik={formik}
                                        options={[
                                            {
                                                value: 'smtp',
                                                label: 'SMTP (Recommended for Production)',
                                            },
                                            {
                                                value: 'sendmail',
                                                label: 'Sendmail',
                                            },
                                            {
                                                value: 'log',
                                                label: 'Log (Testing / Local)',
                                            },
                                        ]}
                                    />
                                    <Select
                                        label="Mail Encryption"
                                        name="mail_encryption"
                                        formik={formik}
                                        options={[
                                            {
                                                value: 'tls',
                                                label: 'TLS (Port 587)',
                                            },
                                            {
                                                value: 'ssl',
                                                label: 'SSL (Port 465)',
                                            },
                                            { value: 'null', label: 'None' },
                                        ]}
                                    />
                                </div>

                                <div className="form-row-2col">
                                    <FormInput
                                        label="SMTP Host"
                                        name="mail_host"
                                        formik={formik}
                                        placeholder="smtp.mailtrap.io or smtp.gmail.com"
                                    />
                                    <FormInput
                                        label="SMTP Port"
                                        name="mail_port"
                                        type="number"
                                        formik={formik}
                                        placeholder="587"
                                    />
                                </div>

                                <div className="form-row-2col">
                                    <FormInput
                                        label="SMTP Username"
                                        name="mail_username"
                                        formik={formik}
                                        placeholder="apikey or user@example.com"
                                    />
                                    <FormInput
                                        label="SMTP Password"
                                        name="mail_password"
                                        type="password"
                                        formik={formik}
                                        placeholder="••••••••••••"
                                    />
                                </div>

                                <div className="form-row-2col">
                                    <FormInput
                                        label="Sender 'From' Email Address"
                                        name="mail_from_address"
                                        type="email"
                                        formik={formik}
                                        placeholder="noreply@robinscomputer.com"
                                    />
                                    <FormInput
                                        label="Sender 'From' Name"
                                        name="mail_from_name"
                                        formik={formik}
                                        placeholder="Robins Computer Official"
                                    />
                                </div>

                                {mailPasswordSet && (
                                    <p className="admin-field-hint">
                                        A password is already saved. Leave the
                                        field blank to keep it, or type a new
                                        one to replace it.
                                    </p>
                                )}

                                {/* Save first, then send: the test uses the
                                    stored settings, not what is on screen. */}
                                <div className="admin-test-email-row">
                                    <FormInput
                                        label="Send a test email to"
                                        name="test_email_to"
                                        type="email"
                                        value={testEmail}
                                        onChange={(e) =>
                                            setTestEmail(e.target.value)
                                        }
                                        placeholder="you@example.com"
                                    />
                                    <Button
                                        type="button"
                                        variant="secondary"
                                        icon={Send}
                                        loading={sendingTest}
                                        disabled={sendingTest || !testEmail}
                                        onClick={handleSendTest}
                                    >
                                        {sendingTest
                                            ? 'Sending…'
                                            : 'Send Test Email'}
                                    </Button>
                                </div>
                                <small className="admin-field-hint">
                                    Save your settings first — the test sends
                                    using what is stored, and reports the SMTP
                                    error directly if it fails.
                                </small>
                            </div>
                        </div>
                    )}

                    {activeTab === 'sms' && (
                        <div className="admin-card">
                            <div className="admin-card-header">
                                <div className="admin-card-title-inline">
                                    <MessageSquare
                                        size={18}
                                        className="admin-card-icon"
                                    />
                                    <h3 className="admin-card-title">
                                        SMS &amp; Order Notifications
                                    </h3>
                                </div>
                            </div>
                            <div className="admin-settings-panel">
                                <p className="admin-field-hint">
                                    Most customers here read a text and never
                                    open the email. Every message costs, so
                                    choose which ones are worth sending — your
                                    courier already texts the customer on
                                    dispatch and delivery.
                                </p>

                                <Checkbox
                                    name="sms_enabled"
                                    label="Send order updates by SMS"
                                    checked={formik.values.sms_enabled}
                                    onChange={formik.handleChange}
                                />

                                {/*
                                 * Who sends, chosen rather than guessed — and only
                                 * that provider's fields are shown, so a leftover
                                 * credential from a previous one cannot look live.
                                 */}
                                <Select
                                    label="Provider"
                                    name="sms_provider"
                                    formik={formik}
                                    options={smsProviders}
                                    helperText={
                                        smsProviders.find(
                                            (p) =>
                                                p.value ===
                                                formik.values.sms_provider,
                                        )?.hint
                                    }
                                />

                                {formik.values.sms_provider === 'greenweb' ? (
                                    <FormInput
                                        label="GreenWeb token"
                                        name="sms_token"
                                        type="password"
                                        formik={formik}
                                        placeholder={
                                            smsSecretsSet.sms_token
                                                ? 'Saved — type to replace'
                                                : 'The token from your GreenWeb account'
                                        }
                                    />
                                ) : (
                                    <>
                                        <div className="form-row-2col">
                                            <FormInput
                                                label="Gateway URL"
                                                name="sms_url"
                                                formik={formik}
                                                placeholder="https://your-provider/api/send"
                                            />
                                            <FormInput
                                                label="Sender ID"
                                                name="sms_sender_id"
                                                formik={formik}
                                                placeholder="The name or number messages arrive from"
                                            />
                                        </div>

                                        <FormInput
                                            label="Gateway API key"
                                            name="sms_api_key"
                                            type="password"
                                            formik={formik}
                                            placeholder={
                                                smsSecretsSet.sms_api_key
                                                    ? 'Saved — type to replace'
                                                    : ''
                                            }
                                        />
                                    </>
                                )}

                                {(smsSecretsSet.sms_token ||
                                    smsSecretsSet.sms_api_key) && (
                                    <p className="admin-field-hint">
                                        A credential is already saved. Leave the
                                        field blank to keep it, or type a new
                                        one to replace it — like the SMTP
                                        password, it is never sent back to this
                                        page.
                                    </p>
                                )}

                                <p className="admin-field-hint">
                                    Only the provider chosen above is used, so a
                                    credential left behind by a previous one
                                    cannot send anything. With none configured,
                                    and only on a local machine, messages are
                                    written to the log so the flow can be
                                    followed without a provider account.
                                </p>

                                {smsEvents.length > 0 && (
                                    <div
                                        className={`admin-sms-events${formik.values.sms_enabled ? '' : ' is-muted'}`}
                                    >
                                        <h4 className="admin-settings-subhead">
                                            Which messages to send
                                        </h4>

                                        {smsEvents.map((event) => (
                                            <label
                                                key={event.key}
                                                className="admin-sms-event"
                                            >
                                                {/*
                                                 * The row is the affordance, so
                                                 * this is the design system's
                                                 * checkbox class on a plain input
                                                 * rather than the Checkbox
                                                 * component, whose own wrapper
                                                 * would shrink the hit area to
                                                 * the tick.
                                                 */}
                                                <input
                                                    type="checkbox"
                                                    className="custom-checkbox-input"
                                                    name={event.key}
                                                    checked={Boolean(
                                                        formik.values[
                                                            event.key
                                                        ],
                                                    )}
                                                    onChange={
                                                        formik.handleChange
                                                    }
                                                    disabled={
                                                        !formik.values
                                                            .sms_enabled
                                                    }
                                                />
                                                <span>
                                                    <strong>
                                                        {event.label}
                                                    </strong>
                                                    <small>{event.hint}</small>
                                                </span>
                                            </label>
                                        ))}

                                        {!formik.values.sms_enabled && (
                                            <p className="admin-field-hint">
                                                Turn SMS on above to change
                                                these.
                                            </p>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {activeTab === 'seo' && (
                        <div className="admin-card">
                            <div className="admin-card-header">
                                <div className="admin-card-title-inline">
                                    <Search
                                        size={18}
                                        className="admin-card-icon"
                                    />
                                    <h3 className="admin-card-title">
                                        Search &amp; Social Preview
                                    </h3>
                                </div>
                            </div>
                            <div>
                                <FormInput
                                    label="Homepage Meta Title"
                                    name="meta_title"
                                    formik={formik}
                                    placeholder="Robins Computer — Genuine PC Hardware in Bangladesh"
                                />
                                <small className="admin-field-hint">
                                    Shown as the clickable headline in search
                                    results. Around 60 characters reads best.
                                </small>

                                <FormInput
                                    label="Meta Description"
                                    name="meta_description"
                                    type="textarea"
                                    rows={3}
                                    formik={formik}
                                    placeholder="Shop genuine processors, graphics cards and custom gaming PCs with official warranty and cash on delivery across Bangladesh."
                                />
                                <small className="admin-field-hint">
                                    The summary under the title in search
                                    results. Around 155 characters.
                                </small>

                                <FormInput
                                    label="Meta Keywords"
                                    name="meta_keywords"
                                    formik={formik}
                                    placeholder="pc builder bangladesh, graphics card, gaming pc, genuine hardware"
                                />

                                {/* Used when a link is pasted into Facebook,
                                    WhatsApp, X and similar. */}
                                <div className="admin-image-field">
                                    <FormInput
                                        label="Social Share Image"
                                        name="og_image"
                                        formik={formik}
                                        placeholder="/images/og-cover.jpg"
                                    />
                                    <div className="admin-image-field-actions">
                                        {formik.values.og_image && (
                                            <img
                                                src={formik.values.og_image}
                                                alt="Social share preview"
                                                className="admin-logo-preview"
                                            />
                                        )}
                                        <Button
                                            type="button"
                                            variant="secondary"
                                            icon={Upload}
                                            loading={uploadingOg}
                                            disabled={uploadingOg}
                                            onClick={() =>
                                                ogInputRef.current?.click()
                                            }
                                        >
                                            {uploadingOg
                                                ? 'Uploading…'
                                                : 'Upload Image'}
                                        </Button>
                                        <input
                                            ref={ogInputRef}
                                            type="file"
                                            accept="image/png,image/jpeg,image/webp"
                                            style={{ display: 'none' }}
                                            onChange={handleOgUpload}
                                        />
                                    </div>
                                    <small className="admin-field-hint">
                                        Shown when someone shares a link on
                                        social media. 1200&times;630 works best.
                                    </small>
                                </div>

                                <div className="form-row-2col">
                                    <FormInput
                                        label="Google Analytics ID"
                                        name="google_analytics_id"
                                        formik={formik}
                                        placeholder="G-XXXXXXXXXX"
                                    />
                                    <FormInput
                                        label="Google Site Verification"
                                        name="google_site_verification"
                                        formik={formik}
                                        placeholder="verification token"
                                    />
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'ticker' && (
                        <div className="admin-card">
                            <div className="admin-card-header">
                                <div className="admin-card-title-inline">
                                    <Bell
                                        size={18}
                                        className="admin-card-icon"
                                    />
                                    <h3 className="admin-card-title">
                                        Header Announcement Ticker
                                    </h3>
                                </div>
                            </div>
                            <div>
                                <div className="admin-field-group">
                                    <FormInput
                                        label="Broadcast Message Text"
                                        name="announcement_text"
                                        type="textarea"
                                        rows={2}
                                        required
                                        formik={formik}
                                        placeholder="Enter promotional banner announcement..."
                                    />
                                    <small className="admin-field-hint">
                                        Anything before the first colon becomes
                                        a heading that stays put while the rest
                                        scrolls.
                                    </small>
                                </div>

                                {/*
                                 * The header has always rendered this badge and
                                 * there was no field for it, so "LIVE OFFER"
                                 * could not be changed from the admin at all.
                                 */}
                                <div className="admin-field-group">
                                    <FormInput
                                        label="Badge Text"
                                        name="announcement_badge"
                                        formik={formik}
                                        placeholder="LIVE OFFER"
                                    />
                                    <small className="admin-field-hint">
                                        The pill at the far left of the ticker,
                                        beside the pulsing dot.
                                    </small>
                                </div>
                                <Checkbox
                                    name="announcement_active"
                                    label="Display Announcement Bar on Storefront Top Header"
                                    checked={formik.values.announcement_active}
                                    onChange={formik.handleChange}
                                />
                                <Checkbox
                                    name="announcement_home"
                                    label="Also show it on the home page, between the banner and the service strip"
                                    checked={
                                        formik.values.announcement_active &&
                                        formik.values.announcement_home
                                    }
                                    disabled={
                                        !formik.values.announcement_active
                                    }
                                    onChange={formik.handleChange}
                                />
                            </div>
                        </div>
                    )}

                    {/* The header's search: two parts the shop can switch off. */}
                    {activeTab === 'ticker' && (
                        <div className="admin-card">
                            <div className="admin-card-header">
                                <div className="admin-card-title-inline">
                                    <Search
                                        size={18}
                                        className="admin-card-icon"
                                    />
                                    <h3 className="admin-card-title">
                                        Header Search
                                    </h3>
                                </div>
                            </div>
                            <div>
                                <Checkbox
                                    name="header_hot_searches"
                                    label='Show "Hot" searches under the search box'
                                    checked={formik.values.header_hot_searches}
                                    onChange={formik.handleChange}
                                />
                                <small className="admin-field-hint">
                                    The scrolling row of popular searches (RTX
                                    4090, Core i9 14900K…) beneath the search
                                    box.
                                </small>
                                <Checkbox
                                    name="header_search_scope"
                                    label='Show the "All Tech" dropdown in the search box'
                                    checked={formik.values.header_search_scope}
                                    onChange={formik.handleChange}
                                />
                                <small className="admin-field-hint">
                                    Lets shoppers search only in-stock, on-sale
                                    or featured items. Off, the search box is
                                    one plain box, as on StarTech, and searches
                                    everything.
                                </small>
                            </div>
                        </div>
                    )}

                    {/* Floating Save Actions */}
                    <div className="admin-form-actions-sticky">
                        <Button
                            type="submit"
                            variant="primary"
                            size="lg"
                            icon={Save}
                            loading={formik.isSubmitting}
                        >
                            Save Configuration
                        </Button>
                    </div>
                </form>
            </div>
        </AdminLayout>
    );
}
