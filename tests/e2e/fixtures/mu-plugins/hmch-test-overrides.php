<?php
/**
 * Plugin Name: HM Code Highlighting test overrides
 * Description: Test fixture. Adds a theme.json colour override to requests that ask for it.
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
							'theme' => [
								'background' => '#102030',
								'text' => '#fafafa',
							],
						],
					],
				],
			]
		);
	}
);
