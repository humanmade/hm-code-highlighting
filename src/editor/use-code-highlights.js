/**
 * Keeps a block's live highlights up to date.
 */
import { useEffect, useRef, useState } from '@wordpress/element';
import {
	clearBlockHighlights,
	getCanvasDocument,
	highlightBlock,
	supportsHighlights,
} from './highlights';

/**
 * Highlights the block's code element in the editor canvas as its content changes.
 *
 * @param {Object} args          The arguments.
 * @param {string} args.clientId The block's client ID.
 * @param {string} args.content  The block's content attribute.
 * @param {string} args.language The block's language attribute.
 * @return {string} The language found for the code, or an empty string until it is known.
 */
export function useCodeHighlights( { clientId, content, language } ) {
	const [ detected, setDetected ] = useState( '' );
	const [ reloads, setReloads ] = useState( 0 );
	const drawnIn = useRef( null );
	const scheduled = useRef( false );

	useEffect( () => {
		const frame = document.querySelector( 'iframe[name="editor-canvas"]' );
		const onLoad = () => setReloads( ( count ) => count + 1 );
		frame?.addEventListener( 'load', onLoad );
		return () => frame?.removeEventListener( 'load', onLoad );
	}, [] );

	useEffect( () => {
		const draw = () => {
			const doc = getCanvasDocument();
			const code = doc.querySelector(
				`[data-block="${ clientId }"] code`
			);

			if ( drawnIn.current && drawnIn.current !== doc ) {
				clearBlockHighlights( drawnIn.current, clientId );
				drawnIn.current = null;
			}
			if ( ! code ) {
				return;
			}

			const supported = supportsHighlights( doc );
			setDetected(
				highlightBlock(
					doc,
					clientId,
					code,
					language,
					supported,
					redraw
				)
			);
			drawnIn.current = supported ? doc : null;
		};
		const redraw = () => {
			if ( ! scheduled.current ) {
				draw();
			}
		};

		scheduled.current = true;
		const frameId = window.requestAnimationFrame( () => {
			scheduled.current = false;
			draw();
		} );

		return () => {
			window.cancelAnimationFrame( frameId );
			scheduled.current = false;
		};
	}, [ clientId, content, language, reloads ] );

	useEffect( () => {
		return () => {
			if ( drawnIn.current ) {
				clearBlockHighlights( drawnIn.current, clientId );
				drawnIn.current = null;
			}
		};
	}, [ clientId ] );

	return detected;
}
