import { describe, expect, it } from 'vitest';
import { getTokens, ROLES } from '../tokens';

/**
 * Gets the source text covered by each token.
 *
 * @param {string} text   The source code.
 * @param {Array}  tokens Tokens from getTokens().
 * @return {Array<[string, string]>} Pairs of role and covered text.
 */
function slices( text, tokens ) {
	return tokens.map( ( { start, end, role } ) => [
		role,
		text.slice( start, end ),
	] );
}

describe( 'getTokens', () => {
	it( 'finds PHP tokens at the right offsets', () => {
		const text =
			"<?php\n// Greet.\nfunction greet( $name ) {\n\treturn 'Hi ' . $name . 42;\n}\n";
		const { language, tokens } = getTokens( text, 'php' );
		const found = slices( text, tokens );

		expect( language ).toBe( 'php' );
		expect( found ).toEqual(
			expect.arrayContaining( [
				[ 'comment', '// Greet.' ],
				[ 'keyword', 'function' ],
				[ 'function', 'greet' ],
				[ 'string', "'Hi '" ],
				[ 'number', '42' ],
			] )
		);
	} );

	it( 'finds JavaScript tokens at the right offsets', () => {
		const text =
			'/* total */\nconst total = items.reduce( ( sum, n ) => sum + n, 0 );\nconsole.log( "done", true );\n';
		const { tokens } = getTokens( text, 'javascript' );
		const found = slices( text, tokens );

		expect( found ).toEqual(
			expect.arrayContaining( [
				[ 'comment', '/* total */' ],
				[ 'keyword', 'const' ],
				[ 'string', '"done"' ],
				[ 'number', 'true' ],
			] )
		);
	} );

	it( 'keeps tokens in order without overlaps', () => {
		const text = 'function a() { return "x\\ny" + 1; } // end\n';
		const { tokens } = getTokens( text, 'javascript' );

		expect( tokens.every( ( { role } ) => ROLES.includes( role ) ) ).toBe(
			true
		);
		expect( tokens.every( ( { start, end } ) => end > start ) ).toBe(
			true
		);
		expect(
			tokens.every(
				( { start }, index ) =>
					index === 0 || start >= tokens[ index - 1 ].end
			)
		).toBe( true );
		expect( tokens[ tokens.length - 1 ].end ).toBeLessThanOrEqual(
			text.length
		);
	} );

	it( 'counts decoded characters so offsets match the source', () => {
		const text = '<a href="x">&amp; tab\t</a>';
		const { tokens } = getTokens( text, 'xml' );
		const found = slices( text, tokens );

		expect( found ).toEqual(
			expect.arrayContaining( [ [ 'string', '"x"' ] ] )
		);
	} );

	it( 'keeps offsets aligned with Windows line endings', () => {
		const text =
			"// one\r\nconst a = 'x';\r\n// two\r\nconst b = 42;\r\n";
		const { tokens } = getTokens( text, 'javascript' );
		const found = slices( text, tokens );

		expect( found ).toEqual(
			expect.arrayContaining( [
				[ 'comment', '// one' ],
				[ 'string', "'x'" ],
				[ 'comment', '// two' ],
				[ 'number', '42' ],
			] )
		);
	} );

	it( 'detects the language when asked to', () => {
		const text =
			'<?php\nfunction greet( $name ) {\n\treturn "Hi " . $name;\n}\n';
		const { language, tokens } = getTokens( text, 'auto' );

		expect( [ 'php', 'php-template' ] ).toContain( language );
		expect( tokens.length ).toBeGreaterThan( 0 );
	} );

	it( 'returns no tokens for an unknown language', () => {
		expect( getTokens( 'x = 1', 'nonsense' ).tokens ).toEqual( [] );
	} );
} );
