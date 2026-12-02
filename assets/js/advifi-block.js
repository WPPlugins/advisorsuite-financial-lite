/**
 * AdvisorSuite Financial Lite — Gutenberg block (editor side).
 * The block is dynamic: the front end is rendered by PHP, so `save` returns null.
 */
(function (wp) {
	'use strict';
	if (!wp || !wp.blocks) return;

	var el = wp.element.createElement;
	var SelectControl = wp.components.SelectControl;
	var useBlockProps = wp.blockEditor && wp.blockEditor.useBlockProps;

	var options = [
		{ value: 'mer', label: 'MER Fee Impact' },
		{ value: 'compound', label: 'Compound Interest' },
		{ value: 'mortgage', label: 'Mortgage / Amortization' },
		{ value: 'carloan', label: 'Car Loan' },
		{ value: 'room', label: 'RRSP/TFSA Contribution Room' }
	];

	wp.blocks.registerBlockType('advisorsuite/calculator', {
		title: 'AdvisorSuite Calculator',
		description: 'A personal-finance calculator from the AdvisorSuite Financial Lite.',
		icon: 'calculator',
		category: 'widgets',
		attributes: {
			calculator: { type: 'string', default: 'compound' }
		},
		edit: function (props) {
			var wrapProps = useBlockProps
				? useBlockProps({ style: { border: '1px dashed #c3c2b7', borderRadius: '10px', padding: '16px' } })
				: { style: { border: '1px dashed #c3c2b7', borderRadius: '10px', padding: '16px' } };
			return el(
				'div',
				wrapProps,
				el('strong', null, 'AdvisorSuite Financial Lite'),
				el(SelectControl, {
					label: 'Calculator',
					value: props.attributes.calculator,
					options: options,
					onChange: function (value) {
						props.setAttributes({ calculator: value });
					}
				}),
				el(
					'p',
					{ style: { color: '#757575', fontSize: '12px', margin: 0 } },
					'The interactive calculator appears on the published page.'
				)
			);
		},
		save: function () {
			return null;
		}
	});
})(window.wp);
