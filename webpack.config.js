const CopyPlugin = require( 'copy-webpack-plugin' );
const defaultConfig = require( '@wordpress/scripts/config/webpack.config' );

const STYLE_ENTRIES = [ 'style', 'editor-canvas' ];

/**
 * Removes the empty script and asset file that webpack emits for each stylesheet-only entry.
 */
class RemoveStyleOnlyScripts {
	apply( compiler ) {
		const { Compilation } = compiler.webpack;
		compiler.hooks.thisCompilation.tap(
			'RemoveStyleOnlyScripts',
			( compilation ) => {
				compilation.hooks.processAssets.tap(
					{
						name: 'RemoveStyleOnlyScripts',
						stage: Compilation.PROCESS_ASSETS_STAGE_REPORT,
					},
					() => {
						STYLE_ENTRIES.forEach( ( name ) => {
							compilation.deleteAsset( `${ name }.js` );
							compilation.deleteAsset( `${ name }.asset.php` );
						} );
					}
				);
			}
		);
	}
}

const { style, ...cacheGroups } =
	defaultConfig.optimization.splitChunks.cacheGroups;

module.exports = {
	...defaultConfig,
	entry: {
		editor: './src/editor.js',
		view: './src/view.js',
		style: './src/style.scss',
		'editor-canvas': './src/editor-canvas.scss',
	},
	optimization: {
		...defaultConfig.optimization,
		splitChunks: { cacheGroups },
	},
	plugins: [
		...defaultConfig.plugins.filter(
			( plugin ) => plugin.constructor.name !== 'RtlCssPlugin'
		),
		new RemoveStyleOnlyScripts(),
		new CopyPlugin( {
			patterns: [
				{ from: 'src/schemes.json', to: 'schemes.json' },
				{ from: 'src/languages.json', to: 'languages.json' },
			],
		} ),
	],
};
