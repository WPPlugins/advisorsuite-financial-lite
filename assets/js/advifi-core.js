/**
 * AdvisorSuite Financial — core calculation engine.
 *
 * Pure functions only: no DOM, no WordPress, no network. This file is shared
 * verbatim between the WordPress plugin, the Chrome extension, and any future
 * platform. All rates are given in percent (e.g. 5 means 5%).
 */
(function (root, factory) {
	if (typeof module === 'object' && module.exports) {
		module.exports = factory(); // Node / bundlers (Chrome extension build)
	} else {
		root.ADVIFICore = factory(); // Browser global (WordPress)
	}
})(typeof self !== 'undefined' ? self : this, function () {
	'use strict';

	var MAX_MONTHS = 1200; // 100-year safety cap on every simulation loop

	function num(v) {
		v = parseFloat(v);
		return isFinite(v) ? v : 0;
	}

	function formatMoney(value, currency) {
		currency = currency || 'CAD';
		var digits = Math.abs(value) >= 1000 ? 0 : 2;
		try {
			return new Intl.NumberFormat('en-CA', {
				style: 'currency',
				currency: currency,
				minimumFractionDigits: digits,
				maximumFractionDigits: digits
			}).format(value);
		} catch (e) {
			return '$' + value.toFixed(digits);
		}
	}

	/** Compact money for axis ticks: $1.2M, $450K. */
	function compactMoney(value, currency) {
		var abs = Math.abs(value);
		var sign = value < 0 ? '-' : '';
		var sym = currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : '$';
		if (abs >= 1e6) return sign + sym + (abs / 1e6).toFixed(1).replace(/\.0$/, '') + 'M';
		if (abs >= 1e3) return sign + sym + (abs / 1e3).toFixed(0) + 'K';
		return sign + sym + abs.toFixed(0);
	}

	function formatMonths(months) {
		var y = Math.floor(months / 12);
		var m = months % 12;
		if (y === 0) return m + ' mo';
		if (m === 0) return y + ' yr' + (y > 1 ? 's' : '');
		return y + ' yr ' + m + ' mo';
	}

	/** Effective monthly rate from a nominal annual rate compounded n times/year. */
	function monthlyRate(annualRatePct, compoundsPerYear) {
		var r = num(annualRatePct) / 100;
		var n = compoundsPerYear || 12;
		return Math.pow(1 + r / n, n / 12) - 1;
	}

	/**
	 * Growth of a lump sum plus regular contributions.
	 * opts: { principal, contribution, contribFreq: 'monthly'|'yearly',
	 *         annualRate, years, compoundFreq }
	 * Returns { series: [{year, balance, contributions, interest}], finalBalance,
	 *           totalContributions, totalInterest }
	 */
	function simulateGrowth(opts) {
		var principal = Math.max(0, num(opts.principal));
		var contribution = Math.max(0, num(opts.contribution));
		var yearly = opts.contribFreq === 'yearly';
		var i = monthlyRate(opts.annualRate, opts.compoundFreq || 12);
		var months = Math.min(MAX_MONTHS, Math.max(0, Math.round(num(opts.years) * 12)));
		var balance = principal;
		var contributed = 0;
		var series = [{ year: 0, balance: balance, contributions: 0, interest: 0 }];
		for (var m = 1; m <= months; m++) {
			balance *= 1 + i;
			if (!yearly && contribution) {
				balance += contribution;
				contributed += contribution;
			}
			if (yearly && contribution && m % 12 === 0) {
				balance += contribution;
				contributed += contribution;
			}
			if (m % 12 === 0) {
				series.push({
					year: m / 12,
					balance: balance,
					contributions: contributed,
					interest: balance - principal - contributed
				});
			}
		}
		return {
			series: series,
			finalBalance: balance,
			totalContributions: contributed,
			totalInterest: balance - principal - contributed
		};
	}

	/**
	 * MER fee-impact comparison: the same portfolio with and without the fee drag.
	 * opts: { initial, contribution, contribFreq, annualReturn, mer, years }
	 */
	function merComparison(opts) {
		var base = {
			principal: opts.initial,
			contribution: opts.contribution,
			contribFreq: opts.contribFreq,
			years: opts.years,
			compoundFreq: 12
		};
		var withoutFees = simulateGrowth(Object.assign({}, base, { annualRate: num(opts.annualReturn) }));
		var withFees = simulateGrowth(Object.assign({}, base, { annualRate: num(opts.annualReturn) - num(opts.mer) }));
		var feesLost = withoutFees.finalBalance - withFees.finalBalance;
		return {
			withoutFees: withoutFees,
			withFees: withFees,
			feesLost: feesLost,
			pctLost: withoutFees.finalBalance > 0 ? (feesLost / withoutFees.finalBalance) * 100 : 0
		};
	}

	/** Standard amortizing payment for principal P at periodic rate i over N periods. */
	function pmt(principal, i, N) {
		if (N <= 0) return principal;
		if (i <= 0) return principal / N;
		return (principal * i) / (1 - Math.pow(1 + i, -N));
	}

	/**
	 * Run an amortization schedule until the balance hits zero.
	 * Returns null if the payment doesn't cover interest (never pays off).
	 */
	function buildSchedule(principal, i, payment, periodsPerYear) {
		if (principal <= 0) return { periods: 0, totalInterest: 0, yearly: [], balanceSeries: [{ year: 0, balance: 0 }] };
		if (payment <= principal * i) return null;
		var balance = principal;
		var totalInterest = 0;
		var periods = 0;
		var maxPeriods = 100 * periodsPerYear;
		var yearly = [];
		var balanceSeries = [{ year: 0, balance: principal }];
		var yr = { year: 1, principalPaid: 0, interestPaid: 0, balance: principal };
		while (balance > 0.005 && periods < maxPeriods) {
			periods++;
			var interest = balance * i;
			var principalPart = Math.min(payment - interest, balance);
			balance -= principalPart;
			totalInterest += interest;
			yr.interestPaid += interest;
			yr.principalPaid += principalPart;
			if (periods % periodsPerYear === 0 || balance <= 0.005) {
				yr.balance = Math.max(0, balance);
				yearly.push(yr);
				balanceSeries.push({ year: yearly.length, balance: Math.max(0, balance) });
				yr = { year: yearly.length + 1, principalPaid: 0, interestPaid: 0, balance: balance };
			}
		}
		return { periods: periods, totalInterest: totalInterest, yearly: yearly, balanceSeries: balanceSeries };
	}

	/**
	 * Mortgage with Canadian semi-annual compounding.
	 * opts: { amount, rate, years, paymentFreq: 'monthly'|'biweekly'|'accel-biweekly'|
	 *         'weekly'|'accel-weekly', extraPayment }
	 */
	function mortgage(opts) {
		var amount = Math.max(0, num(opts.amount));
		var r = num(opts.rate) / 100;
		var years = Math.max(1, num(opts.years));
		var freq = opts.paymentFreq || 'monthly';
		var ppyMap = { monthly: 12, biweekly: 26, 'accel-biweekly': 26, weekly: 52, 'accel-weekly': 52 };
		var ppy = ppyMap[freq] || 12;
		var i = Math.pow(1 + r / 2, 2 / ppy) - 1;
		var payment;
		if (freq === 'accel-biweekly' || freq === 'accel-weekly') {
			var iMonthly = Math.pow(1 + r / 2, 2 / 12) - 1;
			var monthlyPay = pmt(amount, iMonthly, years * 12);
			payment = freq === 'accel-biweekly' ? monthlyPay / 2 : monthlyPay / 4;
		} else {
			payment = pmt(amount, i, Math.round(years * ppy));
		}
		var extra = Math.max(0, num(opts.extraPayment));
		var base = buildSchedule(amount, i, payment, ppy);
		var withExtra = extra > 0 ? buildSchedule(amount, i, payment + extra, ppy) : null;
		return {
			payment: payment,
			periodsPerYear: ppy,
			base: base,
			withExtra: withExtra,
			interestSaved: base && withExtra ? base.totalInterest - withExtra.totalInterest : 0,
			periodsSaved: base && withExtra ? base.periods - withExtra.periods : 0
		};
	}

	/**
	 * Car loan (monthly compounding).
	 * opts: { price, downPayment, tradeIn, rate, termYears }
	 */
	function carLoan(opts) {
		var amount = Math.max(0, num(opts.price) - num(opts.downPayment) - num(opts.tradeIn));
		var i = num(opts.rate) / 100 / 12;
		var N = Math.max(1, Math.round(num(opts.termYears) * 12));
		var payment = pmt(amount, i, N);
		var schedule = buildSchedule(amount, i, payment, 12);
		return {
			loanAmount: amount,
			payment: payment,
			totalInterest: schedule ? schedule.totalInterest : 0,
			totalCost: amount + (schedule ? schedule.totalInterest : 0),
			schedule: schedule
		};
	}

	/**
	 * RRSP / TFSA contribution room.
	 * opts: { accountType: 'rrsp'|'tfsa', income, priorContributions, carryForward,
	 *         annualLimit, marginalRatePct }
	 */
	function contributionRoom(opts) {
		var type = opts.accountType === 'tfsa' ? 'tfsa' : 'rrsp';
		var carry = Math.max(0, num(opts.carryForward));
		var prior = Math.max(0, num(opts.priorContributions));
		var limit = Math.max(0, num(opts.annualLimit));
		var newRoom;
		if (type === 'rrsp') {
			newRoom = Math.min(0.18 * Math.max(0, num(opts.income)), limit);
		} else {
			newRoom = limit;
		}
		var totalRoom = newRoom + carry;
		var remaining = totalRoom - prior;
		var overContributed = remaining < 0;
		remaining = Math.max(0, remaining);
		var taxSavings = type === 'rrsp' ? remaining * (Math.max(0, num(opts.marginalRatePct)) / 100) : 0;
		return {
			accountType: type,
			newRoom: newRoom,
			totalRoom: totalRoom,
			remaining: remaining,
			overContributed: overContributed,
			taxSavings: taxSavings
		};
	}

	return {
		formatMoney: formatMoney,
		compactMoney: compactMoney,
		formatMonths: formatMonths,
		monthlyRate: monthlyRate,
		simulateGrowth: simulateGrowth,
		merComparison: merComparison,
		pmt: pmt,
		mortgage: mortgage,
		carLoan: carLoan,
		contributionRoom: contributionRoom
	};
});
