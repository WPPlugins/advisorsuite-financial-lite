=== AdvisorSuite Financial Lite ===
Contributors: advisorsuite
Tags: calculator, finance, mortgage, compound interest, retirement
Requires at least: 6.0
Tested up to: 7.1
Requires PHP: 7.4
Stable tag: 1.1.2
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Five personal-finance calculators for financial advisors: MER fee impact, compound interest, mortgage, car loan, and RRSP/TFSA contribution room.

== Description ==

AdvisorSuite Financial Lite adds five interactive personal-finance calculators to your site, each available as a Gutenberg block ("AdvisorSuite Calculator") and as a shortcode:

* `[advisorsuite calculator="mer"]` — MER fee impact (growth with vs. without fees)
* `[advisorsuite calculator="compound"]` — compound interest
* `[advisorsuite calculator="mortgage"]` — mortgage / amortization with extra-payment impact
* `[advisorsuite calculator="carloan"]` — car loan
* `[advisorsuite calculator="room"]` — RRSP/TFSA contribution room

Every calculator shows a live chart, works on mobile, defaults to CAD (visitors can switch currency), and displays the disclaimer: "For illustrative purposes only. Not financial advice. Actual returns, rates, and fees will vary."

All five are complete and unrestricted — no capped inputs, no hidden results, no license key, no upsell nag on your pages, and no time limit. All calculations run in the visitor's browser. Nothing is uploaded, and the plugin does not contact any external service.

**What this plugin does not include.** Saving, CSV export, and PDF download are not built into this plugin. Neither are the retirement-savings and debt-payoff calculators. Those are part of AdvisorSuite Financial Pro, a separate paid plugin sold at https://getadvisorsuite.ca/ — you do not need it to use everything described above.

== Installation ==

1. Upload the plugin ZIP via Plugins → Add New → Upload Plugin, then activate it.
2. Add the "AdvisorSuite Calculator" block (or a shortcode) to any page.
3. Optional: pick a default currency under Settings → AdvisorSuite Financial Lite.

== External services ==

This plugin does not use any external services. It makes no outbound HTTP
requests of any kind: no license checks, no payment processing, no analytics,
no remote fonts or scripts. Every calculation runs in the visitor's browser and
nothing is transmitted off the site.

== Frequently Asked Questions ==

= Are the five calculators limited in any way? =
No. They compute in full, with no capped inputs, no hidden results, and no time limit.

= Does the plugin send data anywhere? =
No. Every calculation runs in the visitor's browser, nothing is transmitted, and the plugin makes no external HTTP requests.

= Does it add a credit link to my pages? =
Only if you ask it to. Settings → AdvisorSuite Financial Lite has a checkbox, unticked by default, that adds a "Powered by AdvisorSuite Financial Lite" badge above the results on each calculator. Leave it unticked and nothing is added to your pages.

= What data does the plugin store? =
Two site options: your default currency and the attribution checkbox. Nothing else is stored. Deleting the plugin removes both, except that the currency setting is kept if AdvisorSuite Financial Pro is installed, because Pro uses the same setting.

== Screenshots ==

1. The compound interest calculator on a published page.
2. The plugin settings screen.

== Changelog ==

= 1.1.2 =
* Fix uninstall cleanup.

= 1.1.1 =
* Every function, class, constant, script handle, style handle, CSS class and JavaScript global now has a distinct plugin prefix.
* Uninstalling no longer removes settings shared with AdvisorSuite Financial Pro.
* Activating alongside Pro no longer risks a fatal error; Lite shows a notice and stays inactive instead.

= 1.1.0 =
* Renamed to AdvisorSuite Financial Lite and reduced to five calculators, each complete and unrestricted.
* Removed all license-key, payment, and external-service code. The plugin makes no outbound requests.
* Saving, CSV export, and PDF download are no longer part of this plugin.
* The attribution badge is opt-in, off by default, and redesigned for the top of the results column.
* Prefixed all functions, classes, constants, and options with `advifi_`/`ADVIFI_`.

= 1.0.0 =
* Initial release.
