<?php
/**
 * Plugin Name: HM Code Highlighting test overrides
 * Description: Test fixture. Adds theme.json colour settings and Code block styles to requests that ask for them.
 */

add_filter(
	'wp_theme_json_data_theme',
	function ( WP_Theme_JSON_Data $theme_json ): WP_Theme_JSON_Data {
		if ( ! isset( $_GET['hmch_theme_json'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification.Recommended
			return $theme_json;
		}

		return $theme_json->update_with(
			[
				'version' => WP_Theme_JSON::LATEST_SCHEMA,
				'settings' => [
					'custom' => [
						'code' => [
							'dark' => [
								'function' => 'var(--wp--preset--color--accent-2)',
							],
						],
					],
				],
				'styles' => [
					'blocks' => [
						'core/code' => [
							'color' => [
								'gradient' => 'linear-gradient(135deg, #102030 0%, #304050 100%)',
								'text' => '#fafafa',
							],
						],
					],
				],
			]
		);
	}
);
