// Log hooks for the ES-module client (P3.5). The legacy file was the framework object (gameui) and installed
// these on itself; the Game class is not gameui, so they are installed on bga.gameui. P5.13 rebuilds the log.
const [aspect] = await importDojoLibs(['dojo/aspect']);

export function installLogHooks(game) {
    const gameui = game.bga.gameui;
    // dojo.string.substitute gets gameui as its thisObject, as the legacy hook passed the game object, which was gameui.
    aspect.before(dojo.string, "substitute", function(template, map, transform) {
        return [template, map, transform, gameui];
    });
    // The framework formats log entries and the title bar with its own format_string_recursive: point it at ours.
    gameui.format_string_recursive = (log, args) => game.format_string_recursive(log, args);
}
