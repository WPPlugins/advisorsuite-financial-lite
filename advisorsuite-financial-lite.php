<?php
/**
 * Plugin Name:       AdvisorSuite Financial Lite
 * Description:       Five personal-finance calculators (MER fee impact, compound interest, mortgage, car loan, RRSP/TFSA contribution room) as Gutenberg blocks and shortcodes. Every calculator is complete and unrestricted.
 * Version:           1.1.2
 * Requires at least: 6.0
 * Requires PHP:      7.4
 * Author:            AdvisorSuite
 * License:           GPLv2 or later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       advisorsuite-financial-lite
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/*
 * Edition guard. Keep this block above every function, class and define() in
 * this file.
 *
 * Lite and Pro are two editions of one product and only one may run at a time.
 * Everything Lite declares uses its own prefix (advifili_ / ADVIFILI_), so it
 * can never collide with Pro. Only the option names advifi_currency and
 * advifi_show_badge are deliberately shared, so settings carry over on upgrade.
 * If Pro is active (or already loaded), Lite shows a notice and loads nothing.
 */
$advifili_pro_file   = 'advisorsuite-financial-pro/advisorsuite-financial-pro.php';
$advifili_pro_active = in_array( $advifili_pro_file, (array) get_option( 'active_plugins', array() ), true )
	|| ( is_multisite() && isset( get_site_option( 'active_sitewide_plugins', array() )[ $advifili_pro_file ] ) )
	|| ( defined( 'ADVIFI_EDITION' ) && 'lite' !== ADVIFI_EDITION );

if ( $advifili_pro_active ) {
	add_action(
		'admin_notices',
		static function () {
			echo '<div class="notice notice-warning"><p>' .
				esc_html__( 'AdvisorSuite Financial Lite is inactive because AdvisorSuite Financial Pro is active. Pro includes everything Lite has, so you can deactivate and delete Lite. Your settings are kept.', 'advisorsuite-financial-lite' ) .
				'</p></div>';
		}
	);
	return;
}

// Tells the Pro edition, whichever loads second, that Lite is already running.
if ( ! defined( 'ADVIFI_EDITION' ) ) {
	define( 'ADVIFI_EDITION', 'lite' );
}
define( 'ADVIFILI_VERSION', '1.1.2' );
define( 'ADVIFILI_PATH', plugin_dir_path( __FILE__ ) );
define( 'ADVIFILI_URL', plugin_dir_url( __FILE__ ) );

if ( is_admin() ) {
	require_once ADVIFILI_PATH . 'includes/class-advifili-admin.php';
	ADVIFILI_Admin::init();
}

/** The 5 calculators in Lite: slug => label. Single source of truth for validation. */
function advifili_calculator_types() {
	return array(
		'mer'      => __( 'MER Fee Impact', 'advisorsuite-financial-lite' ),
		'compound' => __( 'Compound Interest', 'advisorsuite-financial-lite' ),
		'mortgage' => __( 'Mortgage / Amortization', 'advisorsuite-financial-lite' ),
		'carloan'  => __( 'Car Loan', 'advisorsuite-financial-lite' ),
		'room'     => __( 'RRSP/TFSA Contribution Room', 'advisorsuite-financial-lite' ),
	);
}

/**
 * Attribution badge on the front end. Off by default: it appears only when the
 * site administrator ticks the opt-in box on the plugin's settings screen.
 */
function advifili_show_badge() {
	return (bool) get_option( 'advifi_show_badge', 0 );
}

add_action( 'init', 'advifili_register_assets' );
function advifili_register_assets() {
	wp_register_style( 'advifi-style', ADVIFILI_URL . 'assets/css/advifi.css', array(), ADVIFILI_VERSION );
	wp_register_script( 'advifi-core', ADVIFILI_URL . 'assets/js/advifi-core.js', array(), ADVIFILI_VERSION, true );
	wp_register_script( 'advifi-ui', ADVIFILI_URL . 'assets/js/advifi-ui.js', array( 'advifi-core' ), ADVIFILI_VERSION, true );

	wp_register_script(
		'advifi-block',
		ADVIFILI_URL . 'assets/js/advifi-block.js',
		array( 'wp-blocks', 'wp-element', 'wp-components', 'wp-block-editor' ),
		ADVIFILI_VERSION,
		true
	);

	register_block_type(
		'advisorsuite/calculator',
		array(
			'editor_script'   => 'advifi-block',
			'render_callback' => 'advifili_render_block',
			'attributes'      => array(
				'calculator' => array(
					'type'    => 'string',
					'default' => 'compound',
				),
			),
		)
	);

	add_shortcode( 'advisorsuite', 'advifili_shortcode' );
}

/** Enqueue front-end assets + settings exactly once, only on pages that use a calculator. */
function advifili_enqueue_front() {
	wp_enqueue_style( 'advifi-style' );
	wp_enqueue_script( 'advifi-ui' );

	static $done = false;
	if ( $done ) {
		return;
	}
	$done = true;
	wp_localize_script(
		'advifi-ui',
		'ADVIFI_SETTINGS',
		array(
			'badge'      => advifili_show_badge(),
			'currency'   => sanitize_text_field( (string) get_option( 'advifi_currency', 'CAD' ) ),
			'disclaimer' => __( 'For illustrative purposes only. Not financial advice. Actual returns, rates, and fees will vary.', 'advisorsuite-financial-lite' ),
		)
	);
}

function advifili_render_calculator( $type ) {
	$types = advifili_calculator_types();
	if ( ! isset( $types[ $type ] ) ) {
		$type = 'compound';
	}
	advifili_enqueue_front();
	return '<div class="advifi-calc" data-calculator="' . esc_attr( $type ) . '"></div>';
}

/** [advisorsuite calculator="mortgage"] */
function advifili_shortcode( $atts ) {
	$atts = shortcode_atts( array( 'calculator' => 'compound' ), $atts, 'advisorsuite' );
	return advifili_render_calculator( sanitize_key( $atts['calculator'] ) );
}

function advifili_render_block( $attributes ) {
	$type = isset( $attributes['calculator'] ) ? sanitize_key( $attributes['calculator'] ) : 'compound';
	return advifili_render_calculator( $type );
}
