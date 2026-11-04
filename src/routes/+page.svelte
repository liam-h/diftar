<script lang="ts">
	type Container = { litres: number; rentPerMonth: number; feePerCollection: number };

	const RESTAFVAL_CONTAINERS: Container[] = [
		{ litres: 40, rentPerMonth: 0.6, feePerCollection: 0.3 },
		{ litres: 140, rentPerMonth: 1.0, feePerCollection: 0.6 },
		{ litres: 240, rentPerMonth: 1.4, feePerCollection: 1.2 }
	];

	const GFT_CONTAINERS: Container[] = [
		{ litres: 40, rentPerMonth: 0.6, feePerCollection: 0.3 },
		{ litres: 140, rentPerMonth: 1.0, feePerCollection: 0.3 }
	];

	const COLLECTIONS_PER_YEAR = 26; // één keer per twee weken
	const WEEKS_PER_YEAR = 52;
	const KG_PER_PERSON = 90; // vrijstelling per persoon per jaar
	const RESTAFVAL_RATE = 0.3; // EUR per kg tot de vrijstelling
	const RESTAFVAL_RATE_OVER = 0.4; // EUR per kg boven de vrijstelling
	const GFT_RATE = 0.2; // EUR per kg, altijd

	const GFT_BAGS = [
		{ litres: 60, pricePer10: 12.5 },
		{ litres: 30, pricePer10: 6.3 },
		{ litres: 15, pricePer10: 3.1 }
	];

	// huidige restafvalzakken: prijs per 10 zakken
	const BAGS = [
		{ litres: 60, pricePer10: 25 },
		{ litres: 30, pricePer10: 12.5 },
		{ litres: 15, pricePer10: 6.3 }
	];

	let restafvalLitres = $state(140);
	let householdSize = $state(1);
	let restafvalKgWeek = $state(0);
	let gftEnabled = $state(false);
	let gftLitres = $state(40);
	let gftKgPerOphaling = $state(0);
	let bagQuantities = $state<number[]>(BAGS.map(() => 0));
	let gftBagQuantities = $state<number[]>(GFT_BAGS.map(() => 0));
	let alleenstaande = $state(false);

	function weightCost(kg: number, persons: number): number {
		const allowance = KG_PER_PERSON * persons;
		if (kg <= allowance) return kg * RESTAFVAL_RATE;
		return allowance * RESTAFVAL_RATE + (kg - allowance) * RESTAFVAL_RATE_OVER;
	}

	const eur = (n: number) =>
		new Intl.NumberFormat('nl-NL', { style: 'currency', currency: 'EUR' }).format(n);
	const num = (n: number) => new Intl.NumberFormat('nl-NL').format(n);

	const restafval = $derived(RESTAFVAL_CONTAINERS.find((c) => c.litres === restafvalLitres)!);
	const gft = $derived(GFT_CONTAINERS.find((c) => c.litres === gftLitres)!);

	const restafvalKgYear = $derived(Math.max(0, restafvalKgWeek || 0) * WEEKS_PER_YEAR);
	const gftKgYear = $derived(Math.max(0, gftKgPerOphaling || 0) * COLLECTIONS_PER_YEAR);

	const restafvalRental = $derived(restafval.rentPerMonth * 12);
	const restafvalCollection = $derived(restafval.feePerCollection * COLLECTIONS_PER_YEAR);
	const restafvalWeight = $derived(weightCost(restafvalKgYear, householdSize));
	const restafvalTotal = $derived(restafvalRental + restafvalCollection + restafvalWeight);

	const gftRental = $derived(gft.rentPerMonth * 12);
	const gftCollection = $derived(gft.feePerCollection * COLLECTIONS_PER_YEAR);
	const gftWeight = $derived(gftKgYear * GFT_RATE);
	const gftTotal = $derived(gftRental + gftCollection + gftWeight);

	const grandTotal = $derived(restafvalTotal + (gftEnabled ? gftTotal : 0));

	const bagsPerWeek = $derived(
		bagQuantities.reduce((sum, q) => sum + Math.max(0, q || 0), 0)
	);
	const bagYearlyCost = $derived(
		BAGS.reduce(
			(sum, bag, i) =>
				sum + Math.max(0, bagQuantities[i] || 0) * WEEKS_PER_YEAR * (bag.pricePer10 / 10),
			0
		)
	);
	// GFT wordt in het huidige systeem al eens per twee weken opgehaald
	const gftBagsPerCollection = $derived(
		gftBagQuantities.reduce((sum, q) => sum + Math.max(0, q || 0), 0)
	);
	const gftBagYearlyCost = $derived(
		GFT_BAGS.reduce(
			(sum, bag, i) =>
				sum +
					Math.max(0, gftBagQuantities[i] || 0) * COLLECTIONS_PER_YEAR * (bag.pricePer10 / 10),
			0
		)
	);

	// milieubelasting in het huidige systeem (verdwijnt met het nieuwe systeem)
	const milieubelasting = $derived(alleenstaande ? 30 : 60);
	const currentYearlyCost = $derived(
		bagYearlyCost + (gftEnabled ? gftBagYearlyCost : 0) + milieubelasting
	);
	const currentParts = $derived(
		[
			`restafvalzakken ${eur(bagYearlyCost)}`,
			...(gftEnabled ? [`GFT-zakken ${eur(gftBagYearlyCost)}`] : []),
			`milieubelasting ${eur(milieubelasting)}`
		].join(' + ')
	);
	const comparing = $derived(bagsPerWeek > 0 || (gftEnabled && gftBagsPerCollection > 0));
	const diffRounded = $derived(Math.round((grandTotal - currentYearlyCost) * 100) / 100);

	const allowanceKg = $derived(KG_PER_PERSON * Math.max(1, householdSize || 1));
	const overKg = $derived(Math.max(0, restafvalKgYear - allowanceKg));
</script>

<svelte:head>
	<title>Diftar – Afvalkosten calculator</title>
</svelte:head>

<main>
	<header>
		<h1>Jaarlijkse afvalkosten</h1>
		<p class="subtitle">
			Bereken wat je per jaar betaalt onder het nieuwe diftar-systeem: containerhuur, de kosten per
			ophaling en een prijs per kilo afval.
		</p>
	</header>

	<!-- ============ RESTAFVAL (verplicht) ============ -->
	<section class="card">
		<div class="card-head">
			<h2>Restafval</h2>
			<span class="badge badge-required">Verplicht</span>
		</div>
		<p class="hint">
			Kies de container die past bij je afvalhoeveelheid. Je restafval wordt één keer per twee weken
			opgehaald ({COLLECTIONS_PER_YEAR}&times; per jaar).
		</p>

		<fieldset class="container-options">
			<legend>Containergrootte</legend>
			{#each RESTAFVAL_CONTAINERS as c (c.litres)}
				<label class="container-option" class:selected={restafvalLitres === c.litres}>
					<input type="radio" name="restafval" value={c.litres} bind:group={restafvalLitres} />
					<span class="litres">{c.litres} l</span>
					<span class="price">{eur(c.rentPerMonth)} / maand huur</span>
					<span class="price">{eur(c.feePerCollection)} / ophaling</span>
				</label>
			{/each}
		</fieldset>

		<div class="inputs">
			<label>
				<span>Hoeveel personen wonen er in je huishouden?</span>
				<input type="number" min="1" step="1" bind:value={householdSize} />
				<small>De voordelige prijs van {eur(RESTAFVAL_RATE)}/kg geldt tot 90 kg per persoon per jaar.</small>
			</label>
			<label>
				<span>Hoe zwaar was je restafvalzak deze week?</span>
				<input type="number" min="0" step="0.1" bind:value={restafvalKgWeek} />
				<small>
					Weeg je zak en vul het gewicht in kg in. We rekenen dat om naar een jaar:
					{num(restafvalKgWeek || 0)} kg per week &times; 52 weken = {num(restafvalKgYear)} kg per jaar.
				</small>
			</label>
		</div>
	</section>

	<!-- ============ GFT (optioneel) ============ -->
	<section class="card card-optional" class:active={gftEnabled}>
		<div class="card-head">
			<h2>GFT <span class="muted">(groente-, fruit- en tuinafval)</span></h2>
			<span class="badge badge-optional">Optioneel</span>
		</div>

		<label class="toggle">
			<input type="checkbox" bind:checked={gftEnabled} />
			<span class="toggle-track" aria-hidden="true"></span>
			<span class="toggle-label">
				{gftEnabled ? 'GFT-container inbegrepen' : 'GFT-container toevoegen (niet verplicht)'}
			</span>
		</label>

		{#if gftEnabled}
			<p class="hint">
				Zelfde principe als restafval: één keer per twee weken opgehaald ({COLLECTIONS_PER_YEAR}&times;
				per jaar). Het tarief is altijd {eur(GFT_RATE)}/kg.
			</p>

			<fieldset class="container-options">
				<legend>Containergrootte</legend>
				{#each GFT_CONTAINERS as c (c.litres)}
					<label class="container-option" class:selected={gftLitres === c.litres}>
						<input type="radio" name="gft" value={c.litres} bind:group={gftLitres} />
						<span class="litres">{c.litres} l</span>
						<span class="price">{eur(c.rentPerMonth)} / maand huur</span>
						<span class="price">{eur(c.feePerCollection)} / ophaling</span>
					</label>
				{/each}
			</fieldset>

			<div class="inputs">
				<label>
					<span>Hoe zwaar was je GFT-zak bij de meest recente ophaling?</span>
					<input type="number" min="0" step="0.1" bind:value={gftKgPerOphaling} />
					<small>
						Altijd {eur(GFT_RATE)}/kg. Dit wordt omgerekend naar {num(gftKgYear)} kg per jaar
						({num(gftKgPerOphaling || 0)} kg per ophaling &times; {COLLECTIONS_PER_YEAR} keer).
					</small>
				</label>
			</div>
		{:else}
			<p class="hint">Er worden geen GFT-kosten meegerekend in het totaal hieronder.</p>
		{/if}
	</section>

	<!-- ============ HUIDIGE SITUATIE (alleen ter vergelijking) ============ -->
	<section class="card">
		<div class="card-head">
			<h2>Wat gebruik je nu?</h2>
			<span class="badge badge-optional">Alleen ter vergelijking</span>
		</div>
		<p class="hint">
			Geef aan welke zakken je nu per week gebruikt en hoeveel. Onderaan zie je of je onder
				het nieuwe systeem meer of minder gaat betalen.
		</p>

		<label class="toggle">
			<input type="checkbox" bind:checked={alleenstaande} />
			<span class="toggle-track" aria-hidden="true"></span>
			<span class="toggle-label">Ik ben alleenstaande, met of zonder minderjarige kinderen ten laste</span>
		</label>
		<p class="hint hint-tight">
			Milieubelasting die je nu betaalt: <strong>{eur(milieubelasting)} per jaar</strong>
			({alleenstaande ? 'alleenstaand, met of zonder minderjarige kinderen ten laste' : 'gezin'}). Deze belasting
			verdwijnt met de invoering van het nieuwe systeem.
		</p>

		<div class="bag-list">
			{#each BAGS as bag, i (bag.litres)}
				<div class="bag-row">
					<div class="bag-info">
						<span class="litres">{bag.litres} l</span>
						<span class="price">
							{eur(bag.pricePer10)} per 10 zakken ({eur(bag.pricePer10 / 10)} per zak)
						</span>
					</div>
					<label class="bag-qty">
						<span>Zakken per week</span>
						<input type="number" min="0" step="1" bind:value={bagQuantities[i]} />
					</label>
				</div>
			{/each}
		</div>

		{#if gftEnabled}
			<div class="bag-subsection">
				<h3>Welke GFT-zakken gebruik je nu?</h3>
				<p class="hint hint-tight">
					GFT wordt nu al eens per twee weken opgehaald. Vul in hoeveel zakken je per ophaling
					buiten zet ({COLLECTIONS_PER_YEAR}&times; per jaar).
				</p>
				<div class="bag-list">
					{#each GFT_BAGS as bag, i (bag.litres)}
						<div class="bag-row">
							<div class="bag-info">
								<span class="litres">{bag.litres} l</span>
								<span class="price">
									{eur(bag.pricePer10)} per 10 zakken ({eur(bag.pricePer10 / 10)} per zak)
								</span>
							</div>
							<label class="bag-qty">
								<span>Zakken per ophaling</span>
								<input type="number" min="0" step="1" bind:value={gftBagQuantities[i]} />
							</label>
						</div>
					{/each}
				</div>
			</div>
		{/if}
	</section>

	<!-- ============ UITKOMST ============ -->
	<section class="card result">
		<h2>Jaarlijkse kosten</h2>

		<table>
			<tbody>
				<tr>
					<th colspan="2" class="group">Restafval &middot; {restafval.litres} l</th>
				</tr>
				<tr>
					<td>Containerhuur ({eur(restafval.rentPerMonth)} &times; 12 maanden)</td>
					<td>{eur(restafvalRental)}</td>
				</tr>
				<tr>
					<td>
						Ophaling om de week ({eur(restafval.feePerCollection)} &times; {COLLECTIONS_PER_YEAR} keer)
					</td>
					<td>{eur(restafvalCollection)}</td>
				</tr>
				<tr>
					<td>
						Gewicht: {num(restafvalKgYear)} kg per jaar ({num(restafvalKgWeek || 0)} kg/week &times; 52)
						&mdash; {num(restafvalKgYear - overKg)} kg &times; {eur(RESTAFVAL_RATE)}
						{#if overKg > 0}
							+ {num(overKg)} kg &times; {eur(RESTAFVAL_RATE_OVER)}
						{/if}
					</td>
					<td>{eur(restafvalWeight)}</td>
				</tr>

				{#if gftEnabled}
					<tr>
						<th colspan="2" class="group">GFT &middot; {gft.litres} l (optioneel)</th>
					</tr>
					<tr>
						<td>Containerhuur ({eur(gft.rentPerMonth)} &times; 12 maanden)</td>
						<td>{eur(gftRental)}</td>
					</tr>
					<tr>
						<td>
							Ophaling om de week ({eur(gft.feePerCollection)} &times; {COLLECTIONS_PER_YEAR} keer)
						</td>
						<td>{eur(gftCollection)}</td>
					</tr>
					<tr>
						<td>
							Gewicht: {num(gftKgYear)} kg per jaar ({num(gftKgPerOphaling || 0)} kg per ophaling
							&times; {COLLECTIONS_PER_YEAR}) &times; {eur(GFT_RATE)}
						</td>
						<td>{eur(gftWeight)}</td>
					</tr>
				{:else}
					<tr>
						<td class="muted">GFT (optioneel)</td>
						<td class="muted">niet inbegrepen</td>
					</tr>
				{/if}

				<tr class="total">
					<td>Totaal per jaar</td>
					<td>{eur(grandTotal)}</td>
				</tr>
			</tbody>
		</table>

		{#if comparing}
			<div class="compare" class:more={diffRounded > 0} class:less={diffRounded < 0}>
				<span class="compare-label">
					{#if diffRounded > 0}
						Onder het nieuwe systeem ga je <strong>meer</strong> betalen
					{:else if diffRounded < 0}
						Onder het nieuwe systeem ga je <strong>minder</strong> betalen
					{:else}
						Onder het nieuwe systeem betaal je <strong>hetzelfde</strong>
					{/if}
				</span>
				<span class="compare-big">
					{#if diffRounded > 0}
						+{eur(diffRounded)}
					{:else if diffRounded < 0}
						&minus;{eur(-diffRounded)}
					{:else}
						{eur(0)}
					{/if}
					<span class="compare-per">per jaar</span>
				</span>
				<span class="compare-sub">
					Nu: {eur(currentYearlyCost)} per jaar ({currentParts}) &middot; Nieuw:
					{eur(grandTotal)} per jaar
				</span>
			</div>
		{:else}
			<p class="compare compare-empty">
				Vul hierboven in welke zakken je nu gebruikt om te zien of je meer of minder gaat betalen.
			</p>
		{/if}
	</section>
</main>

<style>
	:global(body) {
		margin: 0;
		background: #f4f6f8;
		color: #1c2733;
		font-family:
			system-ui,
			-apple-system,
			'Segoe UI',
			Roboto,
			sans-serif;
	}

	main {
		max-width: 760px;
		margin: 0 auto;
		padding: 2.5rem 1.25rem 4rem;
	}

	header h1 {
		margin: 0 0 0.5rem;
		font-size: 1.9rem;
	}

	.subtitle {
		margin: 0 0 2rem;
		color: #55636f;
		line-height: 1.5;
	}

	.card {
		background: #fff;
		border: 1px solid #e2e8ee;
		border-radius: 14px;
		padding: 1.5rem;
		margin-bottom: 1.5rem;
		box-shadow: 0 1px 3px rgba(16, 32, 48, 0.05);
	}

	.card-head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.75rem;
	}

	h2 {
		margin: 0 0 0.75rem;
		font-size: 1.25rem;
	}

	.muted {
		color: #8593a0;
		font-weight: normal;
	}

	.badge {
		font-size: 0.72rem;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		border-radius: 999px;
		padding: 0.25rem 0.7rem;
		white-space: nowrap;
	}

	.badge-required {
		background: #e5eef7;
		color: #25597f;
	}

	.badge-optional {
		background: #eef0f2;
		color: #6a7681;
	}

	.hint {
		margin: 0 0 1.25rem;
		color: #55636f;
		font-size: 0.92rem;
		line-height: 1.5;
	}

	.hint strong {
		color: #1c2733;
	}

	.hint-tight {
		margin: -0.75rem 0 1.25rem;
	}

	/* de optionele kaart oogt zachter zolang deze niet actief is */
	.card-optional {
		border-style: dashed;
		background: #fafbfc;
	}

	.card-optional.active {
		border-style: solid;
		background: #fff;
	}

	.toggle {
		display: inline-flex;
		align-items: center;
		gap: 0.65rem;
		cursor: pointer;
		margin-bottom: 1.25rem;
		user-select: none;
	}

	.toggle input {
		position: absolute;
		opacity: 0;
		width: 0;
		height: 0;
	}

	.toggle-track {
		width: 42px;
		height: 24px;
		border-radius: 999px;
		background: #c9d2da;
		position: relative;
		transition: background 0.15s ease;
		flex-shrink: 0;
	}

	.toggle-track::after {
		content: '';
		position: absolute;
		top: 3px;
		left: 3px;
		width: 18px;
		height: 18px;
		border-radius: 50%;
		background: #fff;
		transition: transform 0.15s ease;
	}

	.toggle input:checked + .toggle-track {
		background: #2f8f5b;
	}

	.toggle input:checked + .toggle-track::after {
		transform: translateX(18px);
	}

	.toggle input:focus-visible + .toggle-track {
		outline: 2px solid #25597f;
		outline-offset: 2px;
	}

	.toggle-label {
		font-weight: 600;
	}

	fieldset.container-options {
		border: 0;
		padding: 0;
		margin: 0 0 1.25rem;
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
		gap: 0.75rem;
	}

	fieldset.container-options legend {
		font-size: 0.85rem;
		font-weight: 600;
		color: #55636f;
		margin-bottom: 0.5rem;
	}

	.container-option {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
		border: 2px solid #e2e8ee;
		border-radius: 10px;
		padding: 0.85rem 1rem;
		cursor: pointer;
		transition:
			border-color 0.12s ease,
			background 0.12s ease;
	}

	.container-option:hover {
		border-color: #b9c6d1;
	}

	.container-option.selected {
		border-color: #2f8f5b;
		background: #f0f8f3;
	}

	.container-option input {
		position: absolute;
		opacity: 0;
		width: 0;
		height: 0;
	}

	.container-option:focus-within {
		outline: 2px solid #25597f;
		outline-offset: 2px;
	}

	.container-option .litres {
		font-size: 1.15rem;
		font-weight: 700;
	}

	.container-option .price {
		font-size: 0.82rem;
		color: #55636f;
	}

	.inputs {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
		gap: 1.25rem;
	}

	.inputs label {
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
		font-weight: 600;
		font-size: 0.92rem;
	}

	.inputs input {
		font: inherit;
		padding: 0.55rem 0.7rem;
		border: 1px solid #c9d2da;
		border-radius: 8px;
		width: 100%;
		box-sizing: border-box;
	}

	.inputs input:focus {
		outline: 2px solid #25597f;
		outline-offset: 1px;
		border-color: #25597f;
	}

	.inputs small {
		font-weight: normal;
		color: #6a7681;
		line-height: 1.45;
	}

	.result table {
		width: 100%;
		border-collapse: collapse;
		font-size: 0.95rem;
	}

	.result td,
	.result th {
		padding: 0.65rem 0.5rem;
		text-align: left;
		border-bottom: 1px solid #eef2f5;
	}

	.result td:last-child {
		text-align: right;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}

	.result th.group {
		background: #f4f6f8;
		font-size: 0.82rem;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: #55636f;
		border-radius: 6px;
	}

	.result tr.total td {
		border-bottom: 0;
		border-top: 2px solid #1c2733;
		font-size: 1.2rem;
		font-weight: 700;
		padding-top: 0.9rem;
	}

	/* huidige zakken */
	.bag-list {
		display: grid;
		gap: 0.75rem;
	}

	.bag-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		border: 2px solid #e2e8ee;
		border-radius: 10px;
		padding: 0.85rem 1rem;
	}

	.bag-info {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
	}

	.bag-info .litres {
		font-size: 1.15rem;
		font-weight: 700;
	}

	.bag-info .price {
		font-size: 0.82rem;
		color: #55636f;
	}

	.bag-qty {
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
		font-size: 0.85rem;
		font-weight: 600;
		white-space: nowrap;
	}

	.bag-qty input {
		font: inherit;
		padding: 0.55rem 0.7rem;
		border: 1px solid #c9d2da;
		border-radius: 8px;
		width: 6rem;
		box-sizing: border-box;
	}

	.bag-qty input:focus {
		outline: 2px solid #25597f;
		outline-offset: 1px;
		border-color: #25597f;
	}

	.bag-subsection {
		margin-top: 1.75rem;
		padding-top: 0.25rem;
		border-top: 1px solid #eef2f5;
	}

	.bag-subsection h3 {
		margin: 1.25rem 0 0.75rem;
		font-size: 1.05rem;
	}

	.bag-subsection .hint-tight {
		margin: -0.25rem 0 1.25rem;
	}

	/* vergelijking oud vs. nieuw */
	.compare {
		margin-top: 1.5rem;
		border-radius: 12px;
		padding: 1.25rem 1.5rem;
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
		background: #eef0f2;
		color: #55636f;
	}

	.compare.more {
		background: #fdecea;
		color: #8c2b22;
	}

	.compare.less {
		background: #e7f6ec;
		color: #1d6b3f;
	}

	.compare-label {
		font-size: 1.05rem;
		font-weight: 600;
	}

	.compare-big {
		font-size: 2.3rem;
		font-weight: 800;
		line-height: 1.1;
		font-variant-numeric: tabular-nums;
	}

	.compare-per {
		font-size: 1rem;
		font-weight: 600;
		margin-left: 0.35rem;
		opacity: 0.8;
	}

	.compare-sub {
		font-size: 0.9rem;
		opacity: 0.85;
	}

	.compare-empty {
		font-size: 0.92rem;
	}
</style>
