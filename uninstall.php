<?php
/**
 * AdvisorSuite Financial Lite — remove this plugin's data when it is deleted.
 *
 * advifi_show_badge belongs to Lite alone. advifi_currency is shared with
 * AdvisorSuite Financial Pro, so it is only removed when Pro is not installed.
 */

if ( ! defined( 'WP_UNINSTALL_PLUGIN' ) ) {
	exit;
}

$advifili_options = array( 'advifi_show_badge' );

if ( ! file_exists( WP_PLUGIN_DIR . '/advisorsuite-financial-pro/advisorsuite-financial-pro.php' ) ) {
	$advifili_options[] = 'advifi_currency';
}

foreach ( $advifili_options as $advifili_option ) {
	delete_option( $advifili_option );
}
