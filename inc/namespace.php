<?php
/**
 * Registers the block attributes, renders highlighted Code blocks and loads assets.
 */

namespace HM\Code_Highlighting;

use WP_HTML_Tag_Processor;

const SCHEMES = [ 'theme', 'light', 'dark', 'system' ];
const STYLE_HANDLE = 'hm-code-highlighting';
const SCRIPT_HANDLE = 'hm-code-highlighting-view';
const EDITOR_SCRIPT_HANDLE = 'hm-code-highlighting-editor';
const EDITOR_STYLE_HANDLE = 'hm-code-highlighting-editor-canvas';

/**
 * Adds the plugin's hooks.
 */
function bootstrap(): void {
	add_action( 'init', __NAMESPACE__ . '\\register_assets' );
	add_filter( 'register_block_type_args', __NAMESPACE__ . '\\register_attributes', 10, 2 );
	add_filter( 'render_block_core/code', __NAMESPACE__ . '\\render_code_block', 10, 2 );
	add_action( 'enqueue_block_editor_assets', __NAMESPACE__ . '\\enqueue_editor_assets' );
	add_action( 'enqueue_block_assets', __NAMESPACE__ . '\\enqueue_editor_canvas_assets' );
}

/**
 * Gets a file path or URL inside the plugin.
 *
 * @param string $path Path relative to the plugin directory.
 * @param bool   $url  Whether to return a URL instead of a file path.
 */
function get_plugin_path( string $path, bool $url = false ): string {
	return $url ? plugins_url( $path, dirname( __DIR__ ) . '/hm-code-highlighting.php' ) : dirname( __DIR__ ) . '/' . $path;
}

/**
 * Reads the dependencies and version of a built script.
 *
 * @param string $name Entry name in the build directory.
 * @return array{dependencies: string[], version: string|false}
 */
function get_asset_data( string $name ): array {
	$file = get_plugin_path( "build/$name.asset.php" );

	return file_exists( $file ) ? require $file : [
		'dependencies' => [],
		'version' => false,
	];
}

/**
 * Gets the names of the supported languages.
 *
 * @return string[]
 */
function get_languages(): array {
	static $languages = null;

	if ( $languages === null ) {
		$data = wp_json_file_decode( get_plugin_path( 'build/languages.json' ), [ 'associative' => true ] );
		$languages = is_array( $data ) ? array_column( $data, 'name' ) : [];
	}

	return $languages;
}

/**
 * Checks whether a value can be used as a block's `language` attribute.
 *
 * @param mixed $language The value to check.
 */
function is_supported_language( $language ): bool {
	return is_string( $language ) && $language !== '' && ( $language === 'auto' || in_array( $language, get_languages(), true ) );
}

/**
 * Checks whether a value is a colour scheme name.
 *
 * @param mixed $scheme The value to check.
 */
function is_valid_scheme( $scheme ): bool {
	return is_string( $scheme ) && in_array( $scheme, SCHEMES, true );
}

/**
 * Gets the colour scheme used by blocks that do not choose one.
 */
function get_default_scheme(): string {
	$scheme = apply_filters( 'hm_code_highlighting_default_scheme', 'theme' );

	return is_valid_scheme( $scheme ) ? $scheme : 'theme';
}

/**
 * Registers the front end and editor assets without loading them.
 */
function register_assets(): void {
	$view = get_asset_data( 'view' );
	wp_register_script(
		SCRIPT_HANDLE,
		get_plugin_path( 'build/view.js', true ),
		$view['dependencies'],
		$view['version'],
		[
			'strategy' => 'defer',
			'in_footer' => true,
		]
	);

	$style_file = get_plugin_path( 'build/style.css' );
	$style_version = file_exists( $style_file ) ? (string) filemtime( $style_file ) : false;
	wp_register_style( STYLE_HANDLE, get_plugin_path( 'build/style.css', true ), [], $style_version );
	wp_register_style( EDITOR_STYLE_HANDLE, get_plugin_path( 'build/editor-canvas.css', true ), [ STYLE_HANDLE ], $style_version );

	$editor = get_asset_data( 'editor' );
	wp_register_script( EDITOR_SCRIPT_HANDLE, get_plugin_path( 'build/editor.js', true ), $editor['dependencies'], $editor['version'], true );
	wp_set_script_translations( EDITOR_SCRIPT_HANDLE, 'hm-code-highlighting' );
}

/**
 * Adds the `language` and `highlightScheme` attributes to the Code block.
 *
 * @param array  $args       Block type arguments.
 * @param string $block_type Block type name.
 */
function register_attributes( array $args, string $block_type ): array {
	if ( $block_type !== 'core/code' ) {
		return $args;
	}

	$args['attributes'] = array_merge(
		$args['attributes'] ?? [],
		[
			'language' => [ 'type' => 'string' ],
			'highlightScheme' => [ 'type' => 'string' ],
		]
	);

	return $args;
}

/**
 * Marks a highlighted Code block's markup and loads the front end assets.
 *
 * Code blocks without a supported `language` are returned unchanged.
 *
 * @param string $content Rendered block content.
 * @param array  $block   Parsed block.
 */
function render_code_block( string $content, array $block ): string {
	$language = $block['attrs']['language'] ?? '';
	if ( ! is_supported_language( $language ) ) {
		return $content;
	}

	$scheme = $block['attrs']['highlightScheme'] ?? '';
	if ( ! is_valid_scheme( $scheme ) ) {
		$scheme = get_default_scheme();
	}

	$processor = new WP_HTML_Tag_Processor( $content );
	if ( ! $processor->next_tag( [
		'tag_name' => 'pre',
		'class_name' => 'wp-block-code',
	] ) ) {
		return $content;
	}
	$processor->add_class( 'hm-code-highlighting' );
	$processor->add_class( "hm-code-scheme-$scheme" );

	if ( ! $processor->next_tag( 'code' ) ) {
		return $content;
	}
	$processor->set_attribute( 'data-hm-language', $language );
	if ( $language !== 'auto' ) {
		$processor->add_class( "language-$language" );
	}

	enqueue_front_end_assets();

	return $processor->get_updated_html();
}

/**
 * Adds the theme colour variables to the stylesheet and enqueues it.
 */
function enqueue_style(): void {
	if ( ! wp_styles()->get_data( STYLE_HANDLE, 'after' ) ) {
		wp_add_inline_style( STYLE_HANDLE, Colors\get_inline_css() );
	}
	wp_enqueue_style( STYLE_HANDLE );
}

/**
 * Enqueues the front end stylesheet and script.
 */
function enqueue_front_end_assets(): void {
	enqueue_style();
	wp_enqueue_script( SCRIPT_HANDLE );
}

/**
 * Enqueues the editor script and gives it the default scheme.
 */
function enqueue_editor_assets(): void {
	wp_enqueue_script( EDITOR_SCRIPT_HANDLE );
	wp_add_inline_script(
		EDITOR_SCRIPT_HANDLE,
		'window.hmCodeHighlightingSettings = ' . wp_json_encode( [ 'defaultScheme' => get_default_scheme() ] ) . ';',
		'before'
	);
}

/**
 * Loads the stylesheets that the editor canvas needs, including inside its iframe.
 */
function enqueue_editor_canvas_assets(): void {
	if ( ! is_admin() ) {
		return;
	}

	register_assets();
	enqueue_style();
	wp_enqueue_style( EDITOR_STYLE_HANDLE );
}
