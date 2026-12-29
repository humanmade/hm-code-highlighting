<?php
/**
 * Works out syntax colours from the active theme.
 */

namespace HM\Code_Highlighting\Colors;

use function HM\Code_Highlighting\get_plugin_path;

const MIN_CONTRAST = 4.5;
const MAX_HUE_DISTANCE = 60;
const MIN_SATURATION = 0.25;
const DARK_LUMINANCE = 0.18;
const MATCHED_ROLES = [ 'keyword', 'string', 'number', 'function', 'type', 'attribute', 'meta' ];

/**
 * Reads the built-in palettes shared with the stylesheets.
 *
 * @return array{roles: string[], schemes: array<string, array{background: string, text: string, colors: array<string, string>}>}
 */
function get_schemes(): array {
	static $schemes = null;

	if ( $schemes === null ) {
		$data = wp_json_file_decode( get_plugin_path( 'build/schemes.json' ), [ 'associative' => true ] );
		$schemes = is_array( $data ) ? $data : [
			'roles' => [],
			'schemes' => [],
		];
	}

	return $schemes;
}

/**
 * Converts an opaque hex or rgb() colour to red, green and blue values.
 *
 * Colours with an alpha below 1 and other colour formats return null.
 *
 * @param string $value A CSS colour.
 * @return int[]|null Red, green and blue from 0 to 255.
 */
function parse_color( string $value ): ?array {
	$value = trim( $value );

	if ( preg_match( '/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i', $value, $matches ) ) {
		$hex = $matches[1];
		if ( strlen( $hex ) <= 4 ) {
			$hex = preg_replace( '/(.)/', '$1$1', $hex );
		}
		if ( strlen( $hex ) === 8 && strtolower( substr( $hex, 6, 2 ) ) !== 'ff' ) {
			return null;
		}

		return [ hexdec( substr( $hex, 0, 2 ) ), hexdec( substr( $hex, 2, 2 ) ), hexdec( substr( $hex, 4, 2 ) ) ];
	}

	if ( preg_match( '/^rgba?\(\s*(\d{1,3})\s*[,\s]\s*(\d{1,3})\s*[,\s]\s*(\d{1,3})\s*(?:[,\/]\s*([\d.]+)(%?)\s*)?\)$/i', $value, $matches ) ) {
		if ( isset( $matches[4] ) && $matches[4] !== '' ) {
			$alpha = (float) $matches[4] / ( $matches[5] === '%' ? 100 : 1 );
			if ( $alpha < 1 ) {
				return null;
			}
		}

		return [ min( 255, (int) $matches[1] ), min( 255, (int) $matches[2] ), min( 255, (int) $matches[3] ) ];
	}

	return null;
}

/**
 * Gets the relative luminance of a colour as defined by WCAG.
 *
 * @param int[] $rgb Red, green and blue from 0 to 255.
 */
function get_luminance( array $rgb ): float {
	[ $red, $green, $blue ] = array_map(
		function ( int $channel ): float {
			$value = $channel / 255;

			return $value <= 0.03928 ? $value / 12.92 : ( ( $value + 0.055 ) / 1.055 ) ** 2.4;
		},
		$rgb
	);

	return 0.2126 * $red + 0.7152 * $green + 0.0722 * $blue;
}

/**
 * Gets the WCAG contrast ratio between two colours.
 *
 * @param int[] $first  Red, green and blue from 0 to 255.
 * @param int[] $second Red, green and blue from 0 to 255.
 */
function get_contrast( array $first, array $second ): float {
	$lighter = max( get_luminance( $first ), get_luminance( $second ) );
	$darker = min( get_luminance( $first ), get_luminance( $second ) );

	return ( $lighter + 0.05 ) / ( $darker + 0.05 );
}

/**
 * Converts a colour to hue, saturation and lightness.
 *
 * @param int[] $rgb Red, green and blue from 0 to 255.
 * @return float[] Hue from 0 to 360, then saturation and lightness from 0 to 1.
 */
function get_hsl( array $rgb ): array {
	[ $red, $green, $blue ] = array_map( fn ( int $channel ): float => $channel / 255, $rgb );
	$max = max( $red, $green, $blue );
	$min = min( $red, $green, $blue );
	$lightness = ( $max + $min ) / 2;
	$delta = $max - $min;

	if ( $delta === 0.0 ) {
		return [ 0.0, 0.0, $lightness ];
	}

	$saturation = $delta / ( 1 - abs( 2 * $lightness - 1 ) );
	if ( $max === $red ) {
		$hue = fmod( ( $green - $blue ) / $delta, 6 );
	} elseif ( $max === $green ) {
		$hue = ( $blue - $red ) / $delta + 2;
	} else {
		$hue = ( $red - $green ) / $delta + 4;
	}

	return [ fmod( $hue * 60 + 360, 360 ), $saturation, $lightness ];
}

/**
 * Gets the angle between two hues, from 0 to 180 degrees.
 *
 * @param float $first  Hue in degrees.
 * @param float $second Hue in degrees.
 */
function get_hue_distance( float $first, float $second ): float {
	$distance = abs( $first - $second );

	return min( $distance, 360 - $distance );
}

/**
 * Converts a preset slug to the form used in CSS variable names.
 *
 * Uses core's conversion when it is available so the names match the variables core prints.
 *
 * @param string $slug The preset slug.
 */
function get_css_slug( string $slug ): string {
	if ( function_exists( '_wp_to_kebab_case' ) ) {
		return _wp_to_kebab_case( $slug );
	}

	return trim( preg_replace( '/[^a-z0-9]+/', '-', strtolower( preg_replace( '/([a-z])(\d)/i', '$1-$2', $slug ) ) ), '-' );
}

/**
 * Gets the palette colours from the theme settings, grouped by origin.
 *
 * @return array<string, array<int, array{slug: string, color: string}>> Origin name to colours, with the theme first.
 */
function get_palettes(): array {
	$settings = wp_get_global_settings( [ 'color', 'palette' ] );
	if ( ! is_array( $settings ) ) {
		return [];
	}

	if ( array_is_list( $settings ) ) {
		$settings = [ 'theme' => $settings ];
	}

	$palettes = [];
	foreach ( [ 'theme', 'custom', 'default' ] as $origin ) {
		foreach ( $settings[ $origin ] ?? [] as $color ) {
			if ( is_array( $color ) && is_string( $color['slug'] ?? null ) && is_string( $color['color'] ?? null ) ) {
				$palettes[ $origin ][] = [
					'slug' => $color['slug'],
					'color' => $color['color'],
				];
			}
		}
	}

	return $palettes;
}

/**
 * Replaces a reference to a palette colour with the colour itself.
 *
 * @param string $value   A CSS colour or a `var(--wp--preset--color--slug)` or `var:preset|color|slug` reference.
 * @param array  $palette Palette colours, as returned by get_palettes() but flattened.
 */
function resolve_color( string $value, array $palette ): string {
	$value = trim( $value );
	$slug = null;

	if ( preg_match( '/^var\(\s*--wp--preset--color--([a-z0-9-]+)\s*\)$/i', $value, $matches ) || preg_match( '/^var:preset\|color\|([a-z0-9-]+)$/i', $value, $matches ) ) {
		$slug = $matches[1];
	}
	if ( $slug === null ) {
		return $value;
	}

	foreach ( $palette as $color ) {
		if ( get_css_slug( $color['slug'] ) === get_css_slug( $slug ) ) {
			return $color['color'];
		}
	}

	return $value;
}

/**
 * Gets the background that code is shown on.
 *
 * Uses the theme's Code block background, then the site background, then white. A background that
 * is translucent or not a plain colour is skipped.
 *
 * @param array $palette Palette colours that references can resolve to.
 * @return int[] Red, green and blue from 0 to 255.
 */
function get_background( array $palette ): array {
	foreach ( [ [ 'blocks', 'core/code', 'color', 'background' ], [ 'color', 'background' ] ] as $path ) {
		$value = wp_get_global_styles( $path );
		if ( is_string( $value ) && $value !== '' ) {
			$rgb = parse_color( resolve_color( $value, $palette ) );
			if ( $rgb !== null ) {
				return $rgb;
			}
		}
	}

	return [ 255, 255, 255 ];
}

/**
 * Picks theme palette colours that suit each role.
 *
 * Each role takes the unused palette colour closest in hue to the built-in colour, as long as the
 * colour is saturated, readable on the background and within 60 degrees of that hue.
 *
 * @param array    $base       Built-in colours by role.
 * @param array    $palette    Theme palette colours with `slug` and `color`.
 * @param array    $background Background red, green and blue.
 * @param string[] $skip       Roles to leave on their built-in colour.
 * @return array<string, string> CSS values by role.
 */
function pick_colors( array $base, array $palette, array $background, array $skip = [] ): array {
	$candidates = [];
	foreach ( $palette as $entry ) {
		$rgb = parse_color( $entry['color'] );
		if ( $rgb === null || get_contrast( $rgb, $background ) < MIN_CONTRAST ) {
			continue;
		}
		[ $hue, $saturation ] = get_hsl( $rgb );
		if ( $saturation >= MIN_SATURATION ) {
			$candidates[ $entry['slug'] ] = $hue;
		}
	}

	$colors = $base;
	foreach ( array_diff( MATCHED_ROLES, $skip ) as $role ) {
		$base_rgb = isset( $base[ $role ] ) ? parse_color( $base[ $role ] ) : null;
		if ( $base_rgb === null ) {
			continue;
		}

		$best = null;
		$best_distance = MAX_HUE_DISTANCE;
		foreach ( $candidates as $slug => $hue ) {
			$distance = get_hue_distance( $hue, get_hsl( $base_rgb )[0] );
			if ( $distance <= $best_distance ) {
				$best = $slug;
				$best_distance = $distance;
			}
		}

		if ( $best !== null ) {
			$colors[ $role ] = 'var(--wp--preset--color--' . get_css_slug( (string) $best ) . ')';
			unset( $candidates[ $best ] );
		}
	}

	return $colors;
}

/**
 * Gets the roles that theme.json sets under `settings.custom.code.theme`.
 *
 * @return string[] Role names.
 */
function get_overridden_roles(): array {
	$settings = wp_get_global_settings( [ 'custom', 'code', 'theme' ] );
	if ( ! is_array( $settings ) ) {
		return [];
	}

	return array_keys( array_filter( $settings, fn ( $value ): bool => is_string( $value ) && $value !== '' ) );
}

/**
 * Gets the colours to use for each role when a block follows the theme.
 *
 * @return array<string, string> CSS values by role.
 */
function get_theme_colors(): array {
	static $colors = null;

	if ( $colors === null ) {
		$data = get_schemes();
		$palettes = get_palettes();
		$background = get_background( array_merge( ...array_values( $palettes ) ) );
		$scheme = get_luminance( $background ) < DARK_LUMINANCE ? 'dark' : 'light';
		$base = $data['schemes'][ $scheme ]['colors'] ?? [];

		$colors = $base ? pick_colors( $base, $palettes['theme'] ?? [], $background, get_overridden_roles() ) : [];

		/**
		 * Filters the colours used by blocks that follow the theme.
		 *
		 * @param array<string, string> $colors CSS values by role.
		 */
		$colors = apply_filters( 'hm_code_highlighting_theme_colors', $colors );
		$colors = is_array( $colors ) ? $colors : [];
	}

	return $colors;
}

/**
 * Gets the CSS that defines the theme colour variables.
 */
function get_inline_css(): string {
	$declarations = '';
	foreach ( get_theme_colors() as $role => $value ) {
		$declarations .= sprintf(
			'--hm-code-auto-%s:%s;',
			preg_replace( '/[^a-z0-9_-]/i', '', (string) $role ),
			preg_replace( '/[{};<>]/', '', (string) $value )
		);
	}

	return ":root{{$declarations}}";
}
