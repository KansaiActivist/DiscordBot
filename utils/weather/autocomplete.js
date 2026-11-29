const { searchCities } = require("./cities");

/**
 * 天気コマンドのオートコンプリート
 * @param {AutocompleteInteraction} interaction
 */
async function weatherAutocomplete(interaction) {

    const focused = interaction.options.getFocused();

    const choices = searchCities(focused)
        .slice(0, 25)
        .map(city => ({
            name: city.name,
            value: city.name
        }));

    await interaction.respond(choices);

}

module.exports = {
    weatherAutocomplete
};