/**
 * AdvisorSuite Financial — front-end UI.
 * Renders every `.advifi-calc` container: input form, live results, chart,
 * disclaimer, and the opt-in AdvisorSuite badge. Depends on advifi-core.js (ADVIFICore).
 */
(function () {
	'use strict';

	var core = window.ADVIFICore;
	if (!core) return;

	var S = window.ADVIFI_SETTINGS || {};
	var PRODUCT = 'AdvisorSuite Financial';
	var DISCLAIMER =
		S.disclaimer ||
		'For illustrative purposes only. Not financial advice. Actual returns, rates, and fees will vary.';

	// Validated default chart palette (light surface).
	var COLORS = {
		series1: '#0f7d7a',
		series2: '#c1841f',
		series3: '#1c3054',
		grid: '#e1e0d9',
		axis: '#c3c2b7',
		muted: '#898781',
		ink: '#0b0b0b'
	};

	/* ---------------------------------------------------------- DOM helpers */

	function h(tag, attrs, children) {
		var el = document.createElement(tag);
		attrs = attrs || {};
		Object.keys(attrs).forEach(function (k) {
			if (k === 'class') el.className = attrs[k];
			else if (k === 'text') el.textContent = attrs[k];
			else if (k === 'html') el.innerHTML = attrs[k];
			else el.setAttribute(k, attrs[k]);
		});
		(children || []).forEach(function (c) {
			if (c) el.appendChild(c);
		});
		return el;
	}

	function debounce(fn, ms) {
		var t;
		return function () {
			clearTimeout(t);
			t = setTimeout(fn, ms);
		};
	}

	/* -------------------------------------------------------------- charts */

	function niceMax(v) {
		if (!(v > 0)) return 1;
		var mag = Math.pow(10, Math.floor(Math.log(v) / Math.LN10));
		var norm = v / mag;
		var step;
		if (norm <= 1) step = 1;
		else if (norm <= 2) step = 2;
		else if (norm <= 2.5) step = 2.5;
		else if (norm <= 5) step = 5;
		else step = 10;
		return step * mag;
	}

	/**
	 * Draw a line or bar chart on a canvas.
	 * cfg: { type, labels, datasets: [{label, color, data, dashed}], yFormat }
	 */
	function makeChart(wrap, cfg, currency) {
		wrap.innerHTML = '';
		var canvas = h('canvas', { class: 'advifi-canvas' });
		var tooltip = h('div', { class: 'advifi-tooltip', style: 'display:none' });
		wrap.appendChild(canvas);
		wrap.appendChild(tooltip);
		var legend = null;
		if (cfg.datasets.length >= 2) {
			legend = h('div', { class: 'advifi-legend' });
			cfg.datasets.forEach(function (ds) {
				legend.appendChild(
					h('span', { class: 'advifi-legend-item' }, [
						h('span', {
							class: 'advifi-swatch' + (ds.dashed ? ' advifi-swatch-dashed' : ''),
							style: 'background:' + (ds.dashed ? 'transparent' : ds.color) + (ds.dashed ? ';border-color:' + ds.color : '')
						}),
						h('span', { text: ds.label })
					])
				);
			});
			wrap.appendChild(legend);
		}

		var geom = null;

		function yFmt(v) {
			return cfg.yFormat ? cfg.yFormat(v) : core.compactMoney(v, currency);
		}

		function draw(hoverIndex) {
			var cssW = wrap.clientWidth || 320;
			var cssH = 240;
			var dpr = window.devicePixelRatio || 1;
			canvas.width = cssW * dpr;
			canvas.height = cssH * dpr;
			canvas.style.width = cssW + 'px';
			canvas.style.height = cssH + 'px';
			var ctx = canvas.getContext('2d');
			ctx.scale(dpr, dpr);
			ctx.clearRect(0, 0, cssW, cssH);
			ctx.font = '11px system-ui, -apple-system, "Segoe UI", sans-serif';

			var padL = 52,
				padR = 10,
				padT = 12,
				padB = 26;
			var plotW = cssW - padL - padR;
			var plotH = cssH - padT - padB;
			var maxVal = 0;
			cfg.datasets.forEach(function (ds) {
				ds.data.forEach(function (v) {
					if (v > maxVal) maxVal = v;
				});
			});
			var yMax = niceMax(maxVal);
			var n = cfg.labels.length;

			// Gridlines + y ticks.
			ctx.strokeStyle = COLORS.grid;
			ctx.fillStyle = COLORS.muted;
			ctx.lineWidth = 1;
			ctx.textAlign = 'right';
			ctx.textBaseline = 'middle';
			for (var g = 0; g <= 4; g++) {
				var yv = (yMax / 4) * g;
				var y = padT + plotH - (plotH * g) / 4;
				ctx.beginPath();
				ctx.moveTo(padL, y);
				ctx.lineTo(cssW - padR, y);
				ctx.stroke();
				ctx.fillText(yFmt(yv), padL - 6, y);
			}
			// Baseline.
			ctx.strokeStyle = COLORS.axis;
			ctx.beginPath();
			ctx.moveTo(padL, padT + plotH);
			ctx.lineTo(cssW - padR, padT + plotH);
			ctx.stroke();

			function xPos(idx) {
				if (cfg.type === 'bar') {
					var slot = plotW / n;
					return padL + slot * idx + slot / 2;
				}
				return n > 1 ? padL + (plotW * idx) / (n - 1) : padL + plotW / 2;
			}
			function yPos(v) {
				return padT + plotH - (plotH * v) / yMax;
			}

			// X labels (about 6, evenly spaced).
			ctx.textAlign = 'center';
			ctx.textBaseline = 'top';
			ctx.fillStyle = COLORS.muted;
			var labelStep = Math.max(1, Math.ceil(n / 6));
			for (var li = 0; li < n; li += labelStep) {
				ctx.fillText(String(cfg.labels[li]), xPos(li), padT + plotH + 6);
			}

			if (cfg.type === 'bar') {
				var ds0 = cfg.datasets[0];
				var slotW = plotW / n;
				var barW = Math.min(56, slotW * 0.6);
				ds0.data.forEach(function (v, idx) {
					var x = xPos(idx) - barW / 2;
					var y = yPos(v);
					var hgt = padT + plotH - y;
					ctx.fillStyle = ds0.colors ? ds0.colors[idx] : ds0.color;
					var rad = Math.min(4, hgt);
					ctx.beginPath();
					ctx.moveTo(x, padT + plotH);
					ctx.lineTo(x, y + rad);
					ctx.arcTo(x, y, x + rad, y, rad);
					ctx.lineTo(x + barW - rad, y);
					ctx.arcTo(x + barW, y, x + barW, y + rad, rad);
					ctx.lineTo(x + barW, padT + plotH);
					ctx.closePath();
					ctx.fill();
					// Direct value label above each bar (few bars only).
					if (n <= 6) {
						ctx.fillStyle = COLORS.ink;
						ctx.textBaseline = 'bottom';
						ctx.fillText(yFmt(v), xPos(idx), y - 3);
						ctx.textBaseline = 'top';
					}
				});
			} else {
				cfg.datasets.forEach(function (ds) {
					ctx.strokeStyle = ds.color;
					ctx.lineWidth = 2;
					ctx.setLineDash(ds.dashed ? [5, 4] : []);
					ctx.beginPath();
					ds.data.forEach(function (v, idx) {
						var x = xPos(idx),
							y = yPos(v);
						if (idx === 0) ctx.moveTo(x, y);
						else ctx.lineTo(x, y);
					});
					ctx.stroke();
					ctx.setLineDash([]);
				});
				// Hover crosshair + markers.
				if (typeof hoverIndex === 'number' && hoverIndex >= 0 && hoverIndex < n) {
					var hx = xPos(hoverIndex);
					ctx.strokeStyle = COLORS.axis;
					ctx.lineWidth = 1;
					ctx.beginPath();
					ctx.moveTo(hx, padT);
					ctx.lineTo(hx, padT + plotH);
					ctx.stroke();
					cfg.datasets.forEach(function (ds) {
						var v = ds.data[hoverIndex];
						if (v === undefined) return;
						ctx.fillStyle = ds.color;
						ctx.beginPath();
						ctx.arc(hx, yPos(v), 4, 0, Math.PI * 2);
						ctx.fill();
						ctx.strokeStyle = '#fcfcfb';
						ctx.lineWidth = 2;
						ctx.stroke();
					});
				}
			}
			geom = { padL: padL, padR: padR, plotW: plotW, n: n, xPos: xPos };
		}

		if (cfg.type !== 'bar') {
			canvas.addEventListener('mousemove', function (ev) {
				if (!geom || geom.n < 2) return;
				var rect = canvas.getBoundingClientRect();
				var x = ev.clientX - rect.left;
				var idx = Math.round(((x - geom.padL) / geom.plotW) * (geom.n - 1));
				idx = Math.max(0, Math.min(geom.n - 1, idx));
				draw(idx);
				var html = '<strong>' + cfg.xTitle + ' ' + cfg.labels[idx] + '</strong>';
				cfg.datasets.forEach(function (ds) {
					if (ds.data[idx] === undefined) return;
					html +=
						'<div><span class="advifi-swatch" style="background:' +
						ds.color +
						'"></span>' +
						ds.label +
						': <b>' +
						core.formatMoney(ds.data[idx], currency) +
						'</b></div>';
				});
				tooltip.innerHTML = html;
				tooltip.style.display = 'block';
				var tx = Math.min(x + 12, wrap.clientWidth - tooltip.offsetWidth - 4);
				tooltip.style.left = Math.max(0, tx) + 'px';
				tooltip.style.top = '8px';
			});
			canvas.addEventListener('mouseleave', function () {
				tooltip.style.display = 'none';
				draw();
			});
		}

		draw();
		wrap.__advifiRedraw = draw; // one live redraw per chart wrapper (see resize handler)
	}

	/* ------------------------------------------------------- form building */

	function fieldEl(f, onInput) {
		var input;
		if (f.type === 'select') {
			input = h('select', { class: 'advifi-input', 'data-key': f.key });
			f.options.forEach(function (o) {
				var opt = h('option', { value: o.value, text: o.label });
				if (o.value === f.def) opt.selected = true;
				input.appendChild(opt);
			});
			input.addEventListener('change', onInput);
		} else {
			input = h('input', {
				class: 'advifi-input',
				type: 'number',
				'data-key': f.key,
				value: f.def,
				min: f.min !== undefined ? f.min : 0,
				step: f.step || (f.type === 'percent' ? 0.05 : 'any')
			});
			input.addEventListener('input', onInput);
		}
		var wrap = h('label', { class: 'advifi-field' }, [
			h('span', { class: 'advifi-field-label', text: f.label }),
			f.type === 'money' || f.type === 'percent'
				? h('span', { class: 'advifi-input-wrap ' + (f.type === 'money' ? 'is-money' : 'is-pct') }, [input])
				: input
		]);
		if (f.help) wrap.appendChild(h('span', { class: 'advifi-help', text: f.help }));
		return wrap;
	}

	function readValues(formEl) {
		var vals = {};
		formEl.querySelectorAll('[data-key]').forEach(function (el) {
			vals[el.getAttribute('data-key')] = el.value;
		});
		return vals;
	}

	/* ------------------------------------------------- calculator definitions */

	function yearsLabels(series) {
		return series.map(function (p) {
			return p.year;
		});
	}

	var CALCS = {
		mer: {
			title: 'MER Fee Impact Calculator',
			fields: [
				{ key: 'initial', label: 'Initial investment', type: 'money', def: 25000 },
				{ key: 'contribution', label: 'Regular contribution', type: 'money', def: 500 },
				{
					key: 'contribFreq', label: 'Contribution frequency', type: 'select', def: 'monthly',
					options: [{ value: 'monthly', label: 'Monthly' }, { value: 'yearly', label: 'Yearly' }]
				},
				{ key: 'annualReturn', label: 'Expected annual return (%)', type: 'percent', def: 6 },
				{ key: 'mer', label: 'Fund MER (%)', type: 'percent', def: 2.2 },
				{ key: 'years', label: 'Investment period (years)', type: 'number', def: 25, min: 1, step: 1 }
			],
			compute: function (v, money) {
				var r = core.merComparison(v);
				return {
					stats: [
						{ label: 'Final balance without fees', value: money(r.withoutFees.finalBalance) },
						{ label: 'Final balance after MER', value: money(r.withFees.finalBalance) },
						{ label: 'Total lost to fees', value: money(r.feesLost), cls: 'warn' },
						{ label: 'Share of final balance lost', value: r.pctLost.toFixed(1) + '%', cls: 'warn' }
					],
					chart: {
						type: 'line',
						xTitle: 'Year',
						labels: yearsLabels(r.withoutFees.series),
						datasets: [
							{ label: 'Without fees', color: COLORS.series1, data: r.withoutFees.series.map(function (p) { return p.balance; }) },
							{ label: 'With MER', color: COLORS.series2, data: r.withFees.series.map(function (p) { return p.balance; }) }
						]
					}
				};
			}
		},

		compound: {
			title: 'Compound Interest Calculator',
			fields: [
				{ key: 'principal', label: 'Starting amount', type: 'money', def: 10000 },
				{ key: 'contribution', label: 'Regular contribution', type: 'money', def: 250 },
				{
					key: 'contribFreq', label: 'Contribution frequency', type: 'select', def: 'monthly',
					options: [{ value: 'monthly', label: 'Monthly' }, { value: 'yearly', label: 'Yearly' }]
				},
				{ key: 'annualRate', label: 'Annual interest rate (%)', type: 'percent', def: 5 },
				{ key: 'years', label: 'Years', type: 'number', def: 20, min: 1, step: 1 },
				{
					key: 'compoundFreq', label: 'Compounding frequency', type: 'select', def: '12',
					options: [
						{ value: '1', label: 'Annually' }, { value: '2', label: 'Semi-annually' },
						{ value: '4', label: 'Quarterly' }, { value: '12', label: 'Monthly' },
						{ value: '365', label: 'Daily' }
					]
				}
			],
			compute: function (v, money) {
				v.compoundFreq = parseInt(v.compoundFreq, 10);
				var r = core.simulateGrowth(v);
				var principal = Math.max(0, parseFloat(v.principal) || 0);
				return {
					stats: [
						{ label: 'Final balance', value: money(r.finalBalance), cls: 'good' },
						{ label: 'Starting amount', value: money(principal) },
						{ label: 'Total contributions', value: money(r.totalContributions) },
						{ label: 'Total interest earned', value: money(r.totalInterest) }
					],
					chart: {
						type: 'line',
						xTitle: 'Year',
						labels: yearsLabels(r.series),
						datasets: [
							{ label: 'Total balance', color: COLORS.series1, data: r.series.map(function (p) { return p.balance; }) },
							{ label: 'Amount invested', color: COLORS.series2, data: r.series.map(function (p) { return principal + p.contributions; }) }
						]
					}
				};
			}
		},

		mortgage: {
			title: 'Mortgage Calculator',
			fields: [
				{ key: 'amount', label: 'Mortgage amount', type: 'money', def: 500000 },
				{ key: 'rate', label: 'Interest rate (%)', type: 'percent', def: 4.5 },
				{ key: 'years', label: 'Amortization (years)', type: 'number', def: 25, min: 1, step: 1 },
				{
					key: 'paymentFreq', label: 'Payment frequency', type: 'select', def: 'monthly',
					options: [
						{ value: 'monthly', label: 'Monthly' },
						{ value: 'biweekly', label: 'Bi-weekly' },
						{ value: 'accel-biweekly', label: 'Accelerated bi-weekly' },
						{ value: 'weekly', label: 'Weekly' },
						{ value: 'accel-weekly', label: 'Accelerated weekly' }
					]
				},
				{ key: 'extraPayment', label: 'Extra payment per payment', type: 'money', def: 0 }
			],
			compute: function (v, money) {
				var r = core.mortgage(v);
				if (!r.base) return { note: 'This payment never pays off the loan — check the rate and amortization.' };
				var freqLabel = { monthly: 'Monthly', biweekly: 'Bi-weekly', 'accel-biweekly': 'Bi-weekly', weekly: 'Weekly', 'accel-weekly': 'Weekly' }[v.paymentFreq] || 'Periodic';
				var stats = [
					{ label: freqLabel + ' payment', value: money(r.payment), cls: 'good' },
					{ label: 'Total interest', value: money(r.base.totalInterest) },
					{ label: 'Paid off in', value: core.formatMonths(Math.round((r.base.periods / r.periodsPerYear) * 12)) }
				];
				var datasets = [
					{ label: 'Balance', color: COLORS.series1, data: r.base.balanceSeries.map(function (p) { return p.balance; }) }
				];
				var labels = r.base.balanceSeries.map(function (p) { return p.year; });
				if (r.withExtra) {
					stats.push({ label: 'Interest saved with extra payments', value: money(r.interestSaved), cls: 'good' });
					stats.push({ label: 'Paid off sooner by', value: core.formatMonths(Math.round((r.periodsSaved / r.periodsPerYear) * 12)), cls: 'good' });
					datasets[0].label = 'Standard payments';
					var extraData = r.withExtra.balanceSeries.map(function (p) { return p.balance; });
					while (extraData.length < labels.length) extraData.push(0);
					datasets.push({ label: 'With extra payments', color: COLORS.series2, data: extraData });
				}
				var rows = r.base.yearly.map(function (y) {
					return ['Year ' + y.year, money(y.principalPaid), money(y.interestPaid), money(y.balance)];
				});
				return {
					stats: stats,
					chart: { type: 'line', xTitle: 'Year', labels: labels, datasets: datasets },
					table: { title: 'Amortization schedule (by year)', head: ['Year', 'Principal paid', 'Interest paid', 'Balance'], rows: rows }
				};
			}
		},

		carloan: {
			title: 'Car Loan Calculator',
			fields: [
				{ key: 'price', label: 'Vehicle price', type: 'money', def: 35000 },
				{ key: 'downPayment', label: 'Down payment', type: 'money', def: 5000 },
				{ key: 'tradeIn', label: 'Trade-in value', type: 'money', def: 0 },
				{ key: 'rate', label: 'Interest rate (%)', type: 'percent', def: 6.9 },
				{ key: 'termYears', label: 'Loan term (years)', type: 'number', def: 5, min: 1, step: 1 }
			],
			compute: function (v, money) {
				var r = core.carLoan(v);
				var rows = r.schedule
					? r.schedule.yearly.map(function (y) {
						return ['Year ' + y.year, money(y.principalPaid), money(y.interestPaid), money(y.balance)];
					})
					: [];
				return {
					stats: [
						{ label: 'Amount financed', value: money(r.loanAmount) },
						{ label: 'Monthly payment', value: money(r.payment), cls: 'good' },
						{ label: 'Total interest', value: money(r.totalInterest) },
						{ label: 'Total cost of the loan', value: money(r.totalCost) }
					],
					chart: r.schedule
						? {
							type: 'line',
							xTitle: 'Year',
							labels: r.schedule.balanceSeries.map(function (p) { return p.year; }),
							datasets: [{ label: 'Loan balance', color: COLORS.series1, data: r.schedule.balanceSeries.map(function (p) { return p.balance; }) }]
						}
						: null,
					table: rows.length ? { title: 'Payoff schedule (by year)', head: ['Year', 'Principal paid', 'Interest paid', 'Balance'], rows: rows } : null
				};
			}
		},

		room: {
			title: 'RRSP / TFSA Contribution Room',
			fields: [
				{
					key: 'accountType', label: 'Account type', type: 'select', def: 'rrsp',
					options: [{ value: 'rrsp', label: 'RRSP' }, { value: 'tfsa', label: 'TFSA' }]
				},
				{ key: 'income', label: 'Earned income last year', type: 'money', def: 90000, help: 'Used for RRSP only (18% of income up to the annual limit).' },
				{ key: 'annualLimit', label: 'This year’s annual limit', type: 'money', def: 32490, help: 'RRSP limit for 2026 is $32,490; TFSA is $7,000. Update to match the current year.' },
				{ key: 'carryForward', label: 'Unused room carried forward', type: 'money', def: 10000 },
				{ key: 'priorContributions', label: 'Contributions already made', type: 'money', def: 5000 },
				{ key: 'marginalRatePct', label: 'Marginal tax rate (%)', type: 'percent', def: 35, help: 'Used to estimate RRSP tax savings.' }
			],
			compute: function (v, money) {
				var r = core.contributionRoom(v);
				var stats = [
					{ label: 'New room this year', value: money(r.newRoom) },
					{ label: 'Total available room', value: money(r.totalRoom) },
					{ label: 'Remaining contribution room', value: money(r.remaining), cls: 'good' }
				];
				if (r.accountType === 'rrsp') {
					stats.push({ label: 'Est. tax savings if fully used', value: money(r.taxSavings), cls: 'good' });
				}
				return {
					stats: stats,
					chart: {
						type: 'bar',
						xTitle: '',
						labels: ['Total room', 'Contributed', 'Remaining'],
						datasets: [{
							label: 'Room',
							color: COLORS.series1,
							colors: [COLORS.series1, COLORS.series2, COLORS.series3],
							data: [r.totalRoom, Math.max(0, parseFloat(v.priorContributions) || 0), r.remaining]
						}]
					},
					note: r.overContributed
						? 'Warning: contributions exceed available room. Over-contributions can trigger CRA penalty tax — verify against your CRA My Account figures.'
						: 'Room figures are estimates. Confirm your exact limit in CRA My Account or on your Notice of Assessment.'
				};
			}
		}
	};

	/* ------------------------------------------------------ result rendering */

	function renderStats(el, stats, note) {
		el.innerHTML = '';
		(stats || []).forEach(function (st) {
			el.appendChild(
				h('div', { class: 'advifi-stat' + (st.cls ? ' is-' + st.cls : '') }, [
					h('span', { class: 'advifi-stat-label', text: st.label }),
					h('span', { class: 'advifi-stat-value', text: st.value })
				])
			);
		});
	}

	function renderTable(el, table) {
		el.innerHTML = '';
		if (!table) return;
		var details = h('details', { class: 'advifi-details' });
		details.appendChild(h('summary', { text: table.title }));
		var tbl = h('table', { class: 'advifi-table' });
		var thead = h('thead');
		var trh = h('tr');
		table.head.forEach(function (c) {
			trh.appendChild(h('th', { text: c }));
		});
		thead.appendChild(trh);
		tbl.appendChild(thead);
		var tbody = h('tbody');
		table.rows.forEach(function (row) {
			var tr = h('tr');
			row.forEach(function (c) {
				tr.appendChild(h('td', { text: c }));
			});
			tbody.appendChild(tr);
		});
		tbl.appendChild(tbody);
		var scroller = h('div', { class: 'advifi-tablewrap' }, [tbl]);
		details.appendChild(scroller);
		el.appendChild(details);
	}

	/**
	 * Opt-in AdvisorSuite badge. Rendered only when the site owner ticks the
	 * attribution box in the plugin settings; it is never shown otherwise.
	 * Sits at the top of the results column, directly above the numbers.
	 */
	function brandBar() {
		return h('div', { class: 'advifi-brandbar' }, [
			h('span', { class: 'advifi-brandbar-mark', text: 'AS' }),
			h('span', { class: 'advifi-brandbar-text' }, [
				h('span', { class: 'advifi-brandbar-eyebrow', text: 'Powered by' }),
				h('strong', { text: PRODUCT })
			])
		]);
	}

	/* --------------------------------------------------------------- build */

	var CURRENCIES = ['CAD', 'USD', 'EUR', 'GBP', 'AUD'];

	function build(container) {
		var type = container.getAttribute('data-calculator') || 'compound';
		var cfg = CALCS[type] || CALCS.compound;
		var currency = S.currency || 'CAD';
		container.innerHTML = '';
		container.classList.add('advifi-card');

		function money(v) {
			return core.formatMoney(v, currency);
		}

		// Header: title + currency picker.
		var currencySel = h('select', { class: 'advifi-input advifi-currency', title: 'Currency' });
		CURRENCIES.forEach(function (c) {
			var opt = h('option', { value: c, text: c });
			if (c === currency) opt.selected = true;
			currencySel.appendChild(opt);
		});
		var headLeft = h('div', { class: 'advifi-head-left' });
		headLeft.appendChild(h('h3', { class: 'advifi-title', text: cfg.title }));
		container.appendChild(h('div', { class: 'advifi-head' }, [headLeft, currencySel]));

		var formCol = h('div', { class: 'advifi-form' });
		var statsEl = h('div', { class: 'advifi-stats' });
		var chartWrap = h('div', { class: 'advifi-chartwrap' });
		var tableEl = h('div');
		var noteEl = h('div', { class: 'advifi-note', style: 'display:none' });
		var resultsCol = h('div', { class: 'advifi-results' }, [
			S.badge ? brandBar() : null,
			statsEl,
			chartWrap,
			tableEl,
			noteEl,
			h('p', { class: 'advifi-disclaimer', text: DISCLAIMER })
		]);
		container.appendChild(h('div', { class: 'advifi-body' }, [formCol, resultsCol]));

		var update = debounce(function () {
			var result = cfg.compute(readValues(formCol), money);
			renderStats(statsEl, result.stats);
			if (result.chart) {
				chartWrap.style.display = '';
				makeChart(chartWrap, result.chart, currency);
			} else {
				chartWrap.style.display = 'none';
				chartWrap.innerHTML = '';
			}
			renderTable(tableEl, result.table);
			if (result.note) {
				noteEl.textContent = result.note;
				noteEl.style.display = '';
			} else {
				noteEl.style.display = 'none';
			}
		}, 150);

		currencySel.addEventListener('change', function () {
			currency = currencySel.value;
			update();
		});

		cfg.fields.forEach(function (f) {
			formCol.appendChild(fieldEl(f, update));
		});
		update();
	}

	function boot() {
		document.querySelectorAll('.advifi-calc').forEach(build);
	}

	window.addEventListener(
		'resize',
		debounce(function () {
			document.querySelectorAll('.advifi-chartwrap').forEach(function (wrap) {
				if (wrap.__advifiRedraw) wrap.__advifiRedraw();
			});
		}, 150)
	);

	// Exposed for non-WordPress hosts (Chrome extension, Zoom app) that swap
	// calculators in place. WordPress pages never need this.
	window.ADVIFIUI = { build: build, bootAll: boot };

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', boot);
	} else {
		boot();
	}
})();
