<?php
/**
 *------
 * BGA framework: © Gregory Isabelli <gisabelli@boardgamearena.com> & Emmanuel Colin <ecolin@boardgamearena.com>
 * FirstAscent implementation : © <Your name here> <Your email address here>
 *
 * This code has been produced on the BGA studio platform for use on http://boardgamearena.com.
 * See http://en.boardgamearena.com/#!doc/Studio for more information.
 * -----
 * 
 * states.inc.php
 */


$machinestates = array(

    // The initial state. Please do not modify.
    1 => array(
        "name" => "gameSetup",
        "description" => "",
        "type" => "manager",
        "action" => "stGameSetup",
        "transitions" => array( "" => 2 )
    ),
    

    40 => array(
            "name" => "matchingTechniques",
            "description" => "Checking for matching Technique Symbols",
            "type" => "game",
            "action" => 'stMatchingTechniques',
            "updateGameProgression" => false,
            "transitions" => array("flagPermanentAssets" => 41)
    ),

    41 => array(
            "name" => "flagPermanentAssets",
            "description" => "",
            "type" => "game",
            "action" => "stFlagPermanentAssets",
            "updateGameProgression" => false,
            "transitions" => array("choosePermanentAssets" => 42, "flipPlayedAssets" => 44)
    ),

    42 => array(
            "name" => "choosePermanentAssets",
            "description" => clienttranslate('Players must decide which Permanent Asset Token(s) to gain'),
            "descriptionmyturn" => clienttranslate('${you} must decide which Permanent Asset Token(s) to gain'),
            "type" => "multipleactiveplayer",
            "args" => "argChoosePermanentAssets",
            "possibleactions" => array("actConfirmPermanentAssets"),
            "transitions" => array("grantPermanentAssets" => 43)
    ),

    43 => array(
            "name" => "grantPermanentAssets",
            "description" => clienttranslate('Taking Permanent Asset token(s)'),
            "type" => "game",
            "action" => "stGrantPermanentAssets",
            "updateGameProgression" => false,
            "transitions" => array("flipPlayedAssets" => 44)
    ),

    44 => array(
            "name" => "flipPlayedAssets",
            "description" => clienttranslate('Flipping over played Assets'),
            "type" => "game",
            "action" => "stFlipPlayedAssets",
            "updateGameProgression" => false,
            "transitions" => array("nextDraw" => 11, "preGameEnd" => 98)
    ),

    98 => array(
           "name" => "preGameEnd",
           "description" => "",
           "type" => "game",
           "action" => "stPreGameEnd",
           "transitions" => array("gameEnd" => 99)
    ),

//     98 => array(
//         "name" => "displayEnd",
//         "description" => clienttranslate(''),
//         "type" => "game",
//         "action" => array("stDisplayEnd"),
//         "updateGameProgression" => false,
//         "transitions" => array("gameEnd" => 99)
//     ),
   
    // Final state.
    // Please do not modify (and do not overload action/args methods).
    99 => array(
        "name" => "gameEnd",
        "description" => clienttranslate("End of game"),
        "type" => "manager",
        "action" => "stGameEnd",
        "args" => "argGameEnd"
    )

);



