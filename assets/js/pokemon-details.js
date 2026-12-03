const detailsContainer = document.getElementById('pokemonDetails')
const pokemonId = Number(new URLSearchParams(window.location.search).get('id'))

const statNames = {
    hp: 'HP',
    attack: 'Ataque',
    defense: 'Defesa',
    'special-attack': 'Ataque especial',
    'special-defense': 'Defesa especial',
    speed: 'Velocidade'
}

function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[character])
}

function formatName(value) {
    return escapeHtml(value.replaceAll('-', ' '))
}

function formatMeasure(value, unit) {
    return `${(value / 10).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} ${unit}`
}

function renderStats(stats) {
    return stats.map(({ base_stat: value, stat }) => {
        const width = Math.min(value, 255) / 255 * 100
        const name = statNames[stat.name] || formatName(stat.name)

        return `
            <li class="stat-row">
                <span>${name}</span>
                <span class="stat-value">${value}</span>
                <div class="stat-bar" role="meter" aria-label="${name}" aria-valuemin="0"
                    aria-valuemax="255" aria-valuenow="${value}">
                    <span style="--stat-width: ${width}%"></span>
                </div>
            </li>
        `
    }).join('')
}

function renderEvolutionNode(node) {
    const children = node.evolves_to.map(renderEvolutionNode).join('')

    return `
        <li>
            ${formatName(node.species.name)}
            ${children ? `<ul>${children}</ul>` : ''}
        </li>
    `
}

function renderPokemon(pokemon, species, evolution) {
    const primaryType = pokemon.types[0].type.name
    const artwork = pokemon.sprites.other?.['official-artwork']?.front_default
        || pokemon.sprites.other?.dream_world?.front_default
        || pokemon.sprites.front_default
    const abilities = pokemon.abilities.map(({ ability, is_hidden: isHidden }) => `
        <li>
            ${formatName(ability.name)}
            ${isHidden ? '<small>(oculta)</small>' : ''}
        </li>
    `).join('')
    const moves = pokemon.moves.map(({ move }) => `<li>${formatName(move.name)}</li>`).join('')

    document.title = `${pokemon.name} | Pokedex`
    detailsContainer.innerHTML = `
        <article class="pokemon-profile">
            <header class="profile-hero ${primaryType}">
                <div class="profile-heading">
                    <span class="number">#${pokemon.id.toString().padStart(3, '0')}</span>
                    <h1>${formatName(pokemon.name)}</h1>
                    <ol class="profile-types">
                        ${pokemon.types.map(({ type }) => `<li class="type">${formatName(type.name)}</li>`).join('')}
                    </ol>
                </div>
                ${artwork ? `<img class="profile-image" src="${escapeHtml(artwork)}" alt="${formatName(pokemon.name)}">` : ''}
            </header>

            <div class="profile-body">
                <section aria-labelledby="stats-title">
                    <h2 id="stats-title">Status base</h2>
                    <ul class="stat-list">${renderStats(pokemon.stats)}</ul>
                </section>

                <section aria-labelledby="abilities-title">
                    <h2 id="abilities-title">Habilidades</h2>
                    <ul class="ability-list">${abilities}</ul>
                </section>

                <section aria-labelledby="evolution-title">
                    <h2 id="evolution-title">Evolução</h2>
                    <ul class="evolution-tree">${renderEvolutionNode(evolution.chain)}</ul>
                </section>

                <details class="move-section">
                    <summary>Movimentos disponíveis (${pokemon.moves.length})</summary>
                    <ul class="move-list">${moves}</ul>
                </details>
            </div>
        </article>
    `
}

function showError(message) {
    detailsContainer.innerHTML = `<p class="error-message" role="alert">${escapeHtml(message)}</p>`
}

if (!Number.isSafeInteger(pokemonId) || pokemonId < 1) {
    showError('Não foi possível identificar o Pokémon. Volte à Pokédex e selecione um card.')
} else {
    pokeApi.getPokemonById(pokemonId)
        .then((pokemon) => pokeApi.getResource(pokemon.species.url)
            .then((species) => pokeApi.getResource(species.evolution_chain.url)
                .then((evolution) => ({ pokemon, species, evolution }))))
        .then(({ pokemon, species, evolution }) => renderPokemon(pokemon, species, evolution))
        .catch((error) => {
            console.error('Erro ao carregar os detalhes do Pokémon:', error)
            showError('Não foi possível carregar os dados deste Pokémon. Tente novamente mais tarde.')
        })
}
