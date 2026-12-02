<?php
/**
 * AdvisorSuite Financial Lite — admin settings page (Settings → AdvisorSuite Financial Lite).
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class ADVIFILI_Admin {

	public static function init() {
		add_action( 'admin_menu', array( __CLASS__, 'add_menu' ) );
		add_action( 'admin_init', array( __CLASS__, 'register_settings' ) );
	}

	public static function add_menu() {
		add_options_page(
			__( 'AdvisorSuite Financial Lite', 'advisorsuite-financial-lite' ),
			__( 'AdvisorSuite Financial Lite', 'advisorsuite-financial-lite' ),
			'manage_options',
			'advisorsuite-financial-lite',
			array( __CLASS__, 'render_page' )
		);
	}

	public static function register_settings() {
		register_setting(
			'advifi_settings',
			'advifi_currency',
			array(
				'type'              => 'string',
				'sanitize_callback' => array( __CLASS__, 'sanitize_currency' ),
				'default'           => 'CAD',
			)
		);
		register_setting(
			'advifi_settings',
			'advifi_show_badge',
			array(
				'type'              => 'boolean',
				'sanitize_callback' => array( __CLASS__, 'sanitize_checkbox' ),
				'default'           => 0,
			)
		);
	}

	public static function currencies() {
		return array( 'CAD', 'USD', 'EUR', 'GBP', 'AUD' );
	}

	public static function sanitize_currency( $value ) {
		$value = strtoupper( sanitize_text_field( (string) $value ) );
		return in_array( $value, self::currencies(), true ) ? $value : 'CAD';
	}

	public static function sanitize_checkbox( $value ) {
		return empty( $value ) ? 0 : 1;
	}

	public static function render_page() {
		if ( ! current_user_can( 'manage_options' ) ) {
			return;
		}
		?>
		<div class="wrap">
			<h1><?php esc_html_e( 'AdvisorSuite Financial Lite', 'advisorsuite-financial-lite' ); ?></h1>

			<p>
				<?php esc_html_e( 'All five calculators below are complete and unrestricted — no capped inputs, no hidden results, no license key, and the plugin never contacts an external service.', 'advisorsuite-financial-lite' ); ?>
			</p>

			<form method="post" action="options.php">
				<?php settings_fields( 'advifi_settings' ); ?>

				<h2><?php esc_html_e( 'Calculators', 'advisorsuite-financial-lite' ); ?></h2>
				<table class="form-table" role="presentation">
					<tr>
						<th scope="row"><label for="advifi_currency"><?php esc_html_e( 'Default currency', 'advisorsuite-financial-lite' ); ?></label></th>
						<td>
							<select id="advifi_currency" name="advifi_currency">
								<?php foreach ( self::currencies() as $cur ) : ?>
									<option value="<?php echo esc_attr( $cur ); ?>" <?php selected( get_option( 'advifi_currency', 'CAD' ), $cur ); ?>><?php echo esc_html( $cur ); ?></option>
								<?php endforeach; ?>
							</select>
							<p class="description"><?php esc_html_e( 'Visitors can switch currency on each calculator.', 'advisorsuite-financial-lite' ); ?></p>
						</td>
					</tr>
				</table>

				<h2><?php esc_html_e( 'Attribution', 'advisorsuite-financial-lite' ); ?></h2>
				<table class="form-table" role="presentation">
					<tr>
						<th scope="row"><?php esc_html_e( 'Credit link', 'advisorsuite-financial-lite' ); ?></th>
						<td>
							<label for="advifi_show_badge">
								<input type="checkbox" id="advifi_show_badge" name="advifi_show_badge" value="1" <?php checked( (int) get_option( 'advifi_show_badge', 0 ), 1 ); ?> />
								<?php esc_html_e( 'Show a small “Powered by AdvisorSuite Financial Lite” badge on each calculator', 'advisorsuite-financial-lite' ); ?>
							</label>
							<p class="description"><?php esc_html_e( 'Off by default. Nothing is added to your pages unless you turn this on, and you can turn it off again at any time.', 'advisorsuite-financial-lite' ); ?></p>
						</td>
					</tr>
				</table>

				<?php submit_button(); ?>
			</form>

			<h2><?php esc_html_e( 'How to add calculators to a page', 'advisorsuite-financial-lite' ); ?></h2>
			<p><?php esc_html_e( 'In the block editor, add the “AdvisorSuite Calculator” block and pick a calculator. Or use a shortcode anywhere:', 'advisorsuite-financial-lite' ); ?></p>
			<ul class="ul-disc">
				<?php foreach ( advifili_calculator_types() as $slug => $label ) : ?>
					<li><code>[advisorsuite calculator="<?php echo esc_html( $slug ); ?>"]</code> — <?php echo esc_html( $label ); ?></li>
				<?php endforeach; ?>
			</ul>

			<h2><?php esc_html_e( 'More calculators', 'advisorsuite-financial-lite' ); ?></h2>
			<p class="description"><?php esc_html_e( 'AdvisorSuite Financial Pro adds two more calculators (retirement savings, debt payoff), saving named client scenarios, CSV export, and branded PDF reports with your own logo and colours.', 'advisorsuite-financial-lite' ); ?></p>
		</div>
		<?php
	}
}
