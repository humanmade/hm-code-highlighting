import { describe, expect, it } from 'vitest';
import { roles, schemes } from '../schemes.json';
import { ROLES } from '../tokens';

/**
 * Gets the WCAG relative luminance of a hex colour.
 *
 * @param {number[]} rgb Red, green and blue from 0 to 255.
 * @return {number} The luminance.
 */
function luminance( rgb ) {
	const [ r, g, b ] = rgb.map( ( channel ) => {
		const value = channel / 255;
		return value <= 0.03928
			? value / 12.92
			: ( ( value + 0.055 ) / 1.055 ) ** 2.4;
	} );
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const toRgb = ( hex ) =>
	[ 1, 3, 5 ].map( ( i ) => parseInt( hex.slice( i, i + 2 ), 16 ) );

const contrast = ( a, b ) => {
	const [ light, dark ] = [ luminance( a ), luminance( b ) ].sort(
		( x, y ) => y - x
	);
	return ( light + 0.05 ) / ( dark + 0.05 );
};

/**
 * Mixes a colour over a background, as color-mix() does in the stylesheet.
 *
 * @param {number[]} color      The colour.
 * @param {number[]} background The background.
 * @param {number}   amount     Share of the colour, from 0 to 1.
 * @return {number[]} The mixed colour.
 */
const mix = ( color, background, amount ) =>
	color.map( ( channel, i ) =>
		Math.round( channel * amount + background[ i ] * ( 1 - amount ) )
	);

describe( 'built-in schemes', () => {
	it( 'has a colour for every role the tokens can have', () => {
		expect( roles ).toEqual( ROLES );
		Object.values( schemes ).forEach( ( scheme ) => {
			expect( Object.keys( scheme.colors ) ).toEqual( roles );
		} );
	} );

	Object.entries( schemes ).forEach( ( [ name, scheme ] ) => {
		const background = toRgb( scheme.background );

		it( `${ name } text reaches a 4.5:1 contrast`, () => {
			expect(
				contrast( toRgb( scheme.text ), background )
			).toBeGreaterThanOrEqual( 4.5 );
		} );

		roles.forEach( ( role ) => {
			it( `${ name } ${ role } reaches a 4.5:1 contrast`, () => {
				expect(
					contrast( toRgb( scheme.colors[ role ] ), background )
				).toBeGreaterThanOrEqual( 4.5 );
			} );
		} );

		[ 'addition', 'deletion' ].forEach( ( role ) => {
			it( `${ name } ${ role } stays readable on its tinted background`, () => {
				const color = toRgb( scheme.colors[ role ] );
				expect(
					contrast( color, mix( color, background, 0.15 ) )
				).toBeGreaterThanOrEqual( 4.5 );
			} );
		} );
	} );
} );
