/**
 * The language dropdown and scheme setting for a highlighted Code block.
 */
import { BlockControls, InspectorControls } from '@wordpress/block-editor';
import {
	Dropdown,
	MenuGroup,
	MenuItem,
	MenuItemsChoice,
	PanelBody,
	SelectControl,
	ToolbarButton,
	ToolbarGroup,
} from '@wordpress/components';
import { __, sprintf } from '@wordpress/i18n';
import { getLanguageLabel, LANGUAGES } from '../languages';
import { getSchemeOptions } from './settings';

const AUTO_LABEL = __( 'Auto-detect', 'hm-code-highlighting' );
const CHOICES = [
	{ value: 'auto', label: AUTO_LABEL },
	...LANGUAGES.map( ( { name, label } ) => ( { value: name, label } ) ),
];

/**
 * Gets the text for the toolbar button.
 *
 * @param {string} language The language attribute.
 * @param {string} detected The detected language, if any.
 * @return {string} The label.
 */
function getToggleLabel( language, detected ) {
	if ( language !== 'auto' ) {
		return getLanguageLabel( language );
	}
	return detected
		? sprintf(
				/* translators: %s: name of the detected language. */
				__( 'Auto-detect: %s', 'hm-code-highlighting' ),
				getLanguageLabel( detected )
			)
		: AUTO_LABEL;
}

/**
 * Renders the block toolbar dropdown and the inspector setting.
 *
 * @param {Object}                       props               The props.
 * @param {Object}                       props.attributes    The block attributes.
 * @param {(attributes: Object) => void} props.setAttributes Updates the block attributes.
 * @param {string}                       props.detected      The detected language.
 * @return {Element} The controls.
 */
export default function Controls( { attributes, setAttributes, detected } ) {
	const { language, highlightScheme } = attributes;

	return (
		<>
			<BlockControls group="other">
				<ToolbarGroup>
					<Dropdown
						popoverProps={ { placement: 'bottom-start' } }
						renderToggle={ ( { isOpen, onToggle } ) => (
							<ToolbarButton
								onClick={ onToggle }
								aria-expanded={ isOpen }
								aria-haspopup="true"
								label={ __(
									'Code language',
									'hm-code-highlighting'
								) }
							>
								{ getToggleLabel( language, detected ) }
							</ToolbarButton>
						) }
						renderContent={ ( { onClose } ) => (
							<>
								<div
									style={ {
										maxHeight: '320px',
										overflowY: 'auto',
									} }
								>
									<MenuGroup
										label={ __(
											'Language',
											'hm-code-highlighting'
										) }
									>
										<MenuItemsChoice
											choices={ CHOICES }
											value={ language }
											onSelect={ ( value ) => {
												setAttributes( {
													language: value,
												} );
												onClose();
											} }
										/>
									</MenuGroup>
								</div>
								<MenuGroup>
									<MenuItem
										onClick={ () => {
											setAttributes( {
												language: undefined,
												highlightScheme: undefined,
											} );
											onClose();
										} }
									>
										{ __(
											'Remove highlighting',
											'hm-code-highlighting'
										) }
									</MenuItem>
								</MenuGroup>
							</>
						) }
					/>
				</ToolbarGroup>
			</BlockControls>
			<InspectorControls>
				<PanelBody
					title={ __( 'Highlighting', 'hm-code-highlighting' ) }
				>
					<SelectControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={ __( 'Colour scheme', 'hm-code-highlighting' ) }
						value={ highlightScheme || '' }
						options={ getSchemeOptions() }
						onChange={ ( value ) =>
							setAttributes( {
								highlightScheme: value || undefined,
							} )
						}
					/>
				</PanelBody>
			</InspectorControls>
		</>
	);
}
