<?php
/**
 * Checks how inc/colors.php measures backgrounds and picks theme colours.
 *
 * Run with `php tests/php/colors-test.php`. Each scenario runs in its own PHP process because
 * get_theme_colors() keeps its result.
 */

namespace HM\Code_Highlighting {
	function get_plugin_path( string $path = '' ): string {
		return $path;
	}
}

namespace {
	const SCHEMES = [
		'roles' => [ 'keyword', 'string' ],
		'schemes' => [
			'light' => [
				'colors' => [
					'keyword' => '#cf222e',
					'string' => '#116329',
				],
			],
			'dark' => [
				'colors' => [
					'keyword' => '#ff7b72',
					'string' => '#7ee787',
				],
			],
		],
	];

	const PALETTE = [
		[
			'slug' => 'base',
			'color' => '#ffffff',
		],
		[
			'slug' => 'contrast',
			'color' => '#000000',
		],
		[
			'slug' => 'red',
			'color' => '#990000',
		],
		[
			'slug' => 'green',
			'color' => '#006600',
		],
	];

	/**
	 * Looks up a nested value.
	 *
	 * @param array $data Nested data.
	 * @param array $path Keys to follow.
	 */
	function lookup( array $data, array $path ) {
		foreach ( $path as $key ) {
			if ( ! is_array( $data ) || ! array_key_exists( $key, $data ) ) {
				return null;
			}
			$data = $data[ $key ];
		}

		return $data;
	}

	function wp_json_file_decode() {
		return SCHEMES;
	}

	function wp_get_global_styles( array $path ) {
		return lookup( $GLOBALS['hm_styles'], $path );
	}

	function wp_get_global_settings( array $path ) {
		return lookup( [ 'color' => [ 'palette' => [ 'theme' => PALETTE ] ] ], $path );
	}

	function apply_filters( string $hook, $value ) {
		return $value;
	}

	/**
	 * Gets the Code block styles for a gradient.
	 *
	 * @param string $gradient A CSS gradient.
	 */
	function code_gradient( string $gradient ): array {
		return [ 'blocks' => [ 'core/code' => [ 'color' => [ 'gradient' => $gradient ] ] ] ];
	}

	$scenarios = [
		'a stop that is not hex or rgb leaves every role on the built-in colour' => [
			'styles' => code_gradient( 'linear-gradient(180deg,#ffffff 0%,hsl(220 40% 10%) 100%)' ),
			'check' => function ( array $result ): array {
				return [
					$result['background']['measured'] === false,
					$result['colors'] === SCHEMES['schemes']['light']['colors'],
				];
			},
		],
		'a translucent stop is not measured' => [
			'styles' => code_gradient( 'linear-gradient(#ffffff,rgba(0,0,0,0.5))' ),
			'check' => fn ( array $result ): array => [ $result['background']['measured'] === false ],
		],
		'a custom property stop is not measured' => [
			'styles' => code_gradient( 'linear-gradient(#fff,var(--wp--custom--tint))' ),
			'check' => fn ( array $result ): array => [ $result['background']['measured'] === false ],
		],
		'a named colour stop is not measured' => [
			'styles' => code_gradient( 'linear-gradient(white,#000)' ),
			'check' => fn ( array $result ): array => [ $result['background']['measured'] === false ],
		],
		'an unparsed solid colour is not measured, and the site colour sets the scheme' => [
			'styles' => [
				'blocks' => [ 'core/code' => [ 'color' => [ 'background' => 'hsl(0 0% 100%)' ] ] ],
				'color' => [ 'background' => '#000000' ],
			],
			'check' => function ( array $result ): array {
				return [
					$result['background']['measured'] === false,
					$result['colors'] === SCHEMES['schemes']['dark']['colors'],
				];
			},
		],
		'an unmeasured gradient is not replaced by the solid colour at the same level' => [
			'styles' => [
				'blocks' => [
					'core/code' => [
						'color' => [
							'gradient' => 'linear-gradient(#fff,transparent)',
							'background' => '#ffffff',
						],
					],
				],
			],
			'check' => fn ( array $result ): array => [ $result['background']['measured'] === false ],
		],
		'an angle and positions are not read as stops' => [
			'styles' => code_gradient( 'linear-gradient(to right,#fff 0%,rgb(0 0 0) 50% 100%)' ),
			'check' => fn ( array $result ): array => [
				$result['background']['measured'] === true,
				$result['background']['colors'] === [ [ 255, 255, 255 ], [ 0, 0, 0 ] ],
			],
		],
		'white to black both parse' => [
			'styles' => code_gradient( 'linear-gradient(#fff,#000)' ),
			'check' => fn ( array $result ): array => [
				$result['background']['measured'] === true,
				$result['background']['colors'] === [ [ 255, 255, 255 ], [ 0, 0, 0 ] ],
			],
		],
		'a measured background still picks palette colours' => [
			'styles' => code_gradient( 'linear-gradient(135deg,#ffffff 0%,#f0f0f0 100%)' ),
			'check' => fn ( array $result ): array => [
				$result['background']['measured'] === true,
				$result['colors']['keyword'] === 'var(--wp--preset--color--red)',
				$result['colors']['string'] === 'var(--wp--preset--color--green)',
			],
		],
		'a preset reference with a fallback resolves the preset' => [
			'styles' => code_gradient( 'linear-gradient(90deg,var(--wp--preset--color--base, #000000) 0%,var(--wp--preset--color--contrast,#ffffff) 100%)' ),
			'check' => fn ( array $result ): array => [
				$result['background']['measured'] === true,
				$result['background']['colors'] === [ [ 255, 255, 255 ], [ 0, 0, 0 ] ],
			],
		],
		'a preset reference that does not exist is not measured' => [
			'styles' => code_gradient( 'linear-gradient(#fff,var(--wp--preset--color--missing, #000))' ),
			'check' => fn ( array $result ): array => [ $result['background']['measured'] === false ],
		],
		'no background measures as white' => [
			'styles' => [],
			'check' => fn ( array $result ): array => [
				$result['background']['measured'] === true,
				$result['background']['colors'] === [ [ 255, 255, 255 ] ],
			],
		],
	];

	if ( isset( $argv[1] ) ) {
		$GLOBALS['hm_styles'] = $scenarios[ $argv[1] ]['styles'];
		require dirname( __DIR__, 2 ) . '/inc/colors.php';

		$palette = array_values( PALETTE );
		echo json_encode(
			[
				'background' => HM\Code_Highlighting\Colors\get_background( $palette, [] ),
				'colors' => HM\Code_Highlighting\Colors\get_theme_colors(),
			]
		);
		exit( 0 );
	}

	$failures = 0;
	foreach ( array_keys( $scenarios ) as $name ) {
		$output = shell_exec( escapeshellarg( PHP_BINARY ) . ' ' . escapeshellarg( __FILE__ ) . ' ' . escapeshellarg( $name ) );
		$result = json_decode( (string) $output, true );
		$passed = is_array( $result ) && ! in_array( false, $scenarios[ $name ]['check']( $result ), true );

		echo ( $passed ? 'ok     ' : 'FAILED ' ) . $name . "\n";
		if ( ! $passed ) {
			echo '       ' . $output . "\n";
			$failures++;
		}
	}

	exit( $failures ? 1 : 0 );
}
