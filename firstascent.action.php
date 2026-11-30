<?php
/**
 *------
 * BGA framework: © Gregory Isabelli <gisabelli@boardgamearena.com> & Emmanuel Colin <ecolin@boardgamearena.com>
 * FirstAscent implementation : © <Your name here> <Your email address here>
 *
 * This code has been produced on the BGA studio platform for use on https://boardgamearena.com.
 * See http://en.doc.boardgamearena.com/Studio for more information.
 * -----
 * 
 * firstascent.action.php
 *
 * FirstAscent main action entry point
 */
  
  
  class action_firstascent extends APP_GameAction
  { 
    // Constructor: please do not modify
   	public function __default()
  	{
  	    if( self::isArg( 'notifwindow') )
  	    {
            $this->view = "common_notifwindow";
  	        $this->viewArgs['table'] = self::getArg( "table", AT_posint, true );
  	    }
  	    else
  	    {
            $this->view = "firstascent_firstascent";
            self::trace( "Complete reinitialization of board game" );
      }
  	} 
    
    public function confirmRerack() {
        self::setAjaxMode();

        $reracked_assets_raw = self::getArg("reracked_assets", AT_numberlist);
        if (substr($reracked_assets_raw, -1) == ',') {
            $reracked_assets_raw = substr($reracked_assets_raw, 0, -1);
        }
        $reracked_assets = explode(',', $reracked_assets_raw);

        $this->game->confirmRerack($reracked_assets);
        self::ajaxResponse();
    }

    public function confirmEnergyDrink() {
        self::setAjaxMode();

        $this->game->confirmEnergyDrink();
        self::ajaxResponse();
    }

    public function confirmBomberAnchor() {
        self::setAjaxMode();

        $discard_ids = self::getArg("discard_ids", AT_numberlist);
        $portaledge_to_draw_raw = self::getArg("portaledge_to_draw", AT_numberlist);

        if (substr($portaledge_to_draw_raw, -1) == ',') {
            $portaledge_to_draw_raw = substr($portaledge_to_draw_raw, 0, -1);
        }
        if ($portaledge_to_draw_raw == '') {
            $portaledge_to_draw = [];
        } else {
            $portaledge_to_draw = explode(',', $portaledge_to_draw_raw);
        }

        $this->game->confirmBomberAnchor($discard_ids, $portaledge_to_draw);
        self::ajaxResponse();
    }

    public function confirmLuckyChalkbag() {
        self::setAjaxMode();

        $button = self::getArg("button", AT_alphanum);
        $current_face = self::getArg("current_face", AT_alphanum);

        $this->game->confirmLuckyChalkbag($button, $current_face);
        self::ajaxResponse();
    }

    public function confirmRiskSummitBeta() {
        self::setAjaxMode();
        $this->game->confirmRiskSummitBeta();
        self::ajaxResponse();
    }
  }
  
