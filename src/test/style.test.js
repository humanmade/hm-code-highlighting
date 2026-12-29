import { execFileSync } from 'node:child_process';
import path from 'node:path';
import * as sass from 'sass';
import { beforeAll, describe, expect, it } from 'vitest';
import { roles, schemes } from '../schemes.json';

const root = path.resolve( __dirname, '../..' );

describe( 'style.scss', () => {
	let css;

	beforeAll( () => {
		execFileSync( 'node', [ 'bin/generate-scss.js' ], { cwd: root } );
		css = sass.compile( path.join( root, 'src/style.scss' ), {
			loadPaths: [ path.join( root, 'src' ) ],
		} ).css;
	} );

	/**
	 * Gets the body of the first rule with this exact selector.
	 *
	 * @param {string} selector The selector.
	 * @return {string} The declarations inside the rule.
	 */
	const ruleBody = ( selector ) => {
		const start = css.indexOf( `${ selector } {` );
		expect( start ).toBeGreaterThan( -1 );
		return css.slice(
			css.indexOf( '{', start ),
			css.indexOf( '}', start )
		);
	};

	Object.entries( schemes ).forEach( ( [ name, scheme ] ) => {
		const body = () =>
			ruleBody( `.hm-code-highlighting.hm-code-scheme-${ name }` );

		it( `reads every ${ name } value through the CSS property, theme.json, then the default`, () => {
			const values = {
				background: scheme.background,
				text: scheme.text,
				...scheme.colors,
			};
			Object.entries( values ).forEach( ( [ key, value ] ) => {
				expect( body() ).toContain(
					`--hm-code-${ key }: var(--hm-code-${ name }-${ key }, var(--wp--custom--code--${ name }--${ key }, ${ value }));`
				);
			} );
		} );
	} );

	it( 'falls back to the computed colour for each role in the theme scheme', () => {
		const body = ruleBody( '.hm-code-highlighting.hm-code-scheme-theme' );
		roles.forEach( ( role ) => {
			expect( body ).toContain(
				`--hm-code-${ role }: var(--hm-code-theme-${ role }, var(--wp--custom--code--theme--${ role }, var(--hm-code-auto-${ role })));`
			);
		} );
	} );

	it( 'leaves the Code block background and text colour to the theme in the theme scheme', () => {
		expect( css ).not.toMatch( /scheme-theme[^{]*\{[^}]*background/ );
		expect( css ).not.toMatch( /scheme-theme[^{]*\{[^}]*[^-]color:/ );
		expect( css ).not.toContain( '--hm-code-theme-background' );
		expect( css ).not.toContain( '--hm-code-theme-text' );
	} );

	it( 'uses the dark values for the system scheme under the media query', () => {
		const media = css.slice(
			css.indexOf( '@media (prefers-color-scheme: dark)' )
		);
		expect( media ).toContain(
			`--hm-code-function: var(--hm-code-dark-function, var(--wp--custom--code--dark--function, ${ schemes.dark.colors.function }));`
		);
	} );
} );
