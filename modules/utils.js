define([ "dojo", "dojo/_base/declare", "ebg/core/gamegui"], 
	function( dojo, declare ) {
		let game;
		return declare("bgagame.utils", null, {
			constructor: function(game_object) { 
				game = game_object;
				console.log('utils constructor');

				this.log_span_num = 0;
				this.clicks = [];
				this.selectables = [];
				this.selectable_tokens = [];
				this.selectable_skills = [];
				this.selectable_pitches = [];
				this.selectable_wraps = [];
				this.selectable_gears = [];
				this.button_undo = false;
				this.active_zIndex_map = new Map();
				this.trifecta_selections = {};
			},

			// animations
			moveToNewParent: function(ele, destination, adjust=null, orientation=false, offset_method=false) { // takes nodes
	            const beforeAnimation = (ele, destination, adjust, orientation, offset_method) => {

	            	const origin = offset_method ? destination : ele.parentElement;
					const stacking_context_root = this.getStackingContextRoot(origin, destination);
					const ele_original_zIndex_inline = ele.style.zIndex;
					const ele_original_zIndex_computed = window.getComputedStyle(ele).zIndex === 'auto' ? 0 : Number(window.getComputedStyle(ele).zIndex);
					const animate_in_front =
						$('ebd-body').classList.contains('mobile_version') &&
						!$('page-title').classList.contains('fixed-page-title');
					const temp_zIndex = animate_in_front ? 1053 : 700;
					ele.style.zIndex = String(temp_zIndex + ele_original_zIndex_computed);

					// guard against race condition from recording root_original_zIndex when several calls are firing concurrently
					const root_tracker = this.active_zIndex_map.get(stacking_context_root);
					if (!root_tracker) {
						const root_original_zIndex_inline = stacking_context_root.style.zIndex;
						const root_original_zIndex_computed = window.getComputedStyle(stacking_context_root).zIndex === 'auto' ? 0 : Number(window.getComputedStyle(stacking_context_root).zIndex);
						this.active_zIndex_map.set(stacking_context_root, {
							count: 1,
							original_zIndex: root_original_zIndex_inline,
						});

						if (!stacking_context_root.classList.contains('pitch') && stacking_context_root.id !== 'board' && !origin.classList.contains('rope_overflow')) {
							stacking_context_root.style.zIndex = String(root_original_zIndex_computed + temp_zIndex);
						}
					} else {
						root_tracker.count++;
					}

					if (origin !== stacking_context_root) {
						const origin_tracker = this.active_zIndex_map.get(origin);
						if (!origin_tracker) {
							const origin_original_zIndex_inline = origin.style.zIndex;
							const origin_original_zIndex_computed = window.getComputedStyle(origin).zIndex === 'auto' ? 0 : Number(window.getComputedStyle(origin).zIndex);
							this.active_zIndex_map.set(origin, {
								count: 1,
								original_zIndex: origin_original_zIndex_inline,
							});

							if (!origin.classList.contains('pitch') && origin.id !== 'board' && !origin.classList.contains('rope_overflow')) {
								origin.style.zIndex = String(origin_original_zIndex_computed + temp_zIndex);
							}
						} else {
							origin_tracker.count++;
						}
					}

	            	if (orientation === 'straighten') { origin.style.transform = 'rotate(0deg)'; }

					if (offset_method) {

						let start_pos;

						// remove margins related to previous portion of anim
						if (ele.parentElement.id === 'board' && ele.classList.contains('symbol_token')) {
							ele.style.marginRight = '0';
							start_pos = ele.getBoundingClientRect();
							ele.style.marginRight = '';
						}
						else { start_pos = ele.getBoundingClientRect(); }

						destination.appendChild(ele);
						const end_pos = ele.getBoundingClientRect();

						// measure destination parent's rendered scale ratio (Screen px vs Layout px)
						const dest_rect = destination.getBoundingClientRect();
						const parent_scale_x = (destination.offsetWidth && dest_rect.width) ? (dest_rect.width / destination.offsetWidth) : 1;
						const parent_scale_y = (destination.offsetHeight && dest_rect.height) ? (dest_rect.height / destination.offsetHeight) : 1;

						// convert viewport pixel delta into destination's local coordinate space
						const x_diff = (start_pos.left - end_pos.left) / parent_scale_x;
						const y_diff = (start_pos.top - end_pos.top) / parent_scale_y;

						// size ratio between start and end layout positions
						const scale_x = end_pos.width ? start_pos.width / end_pos.width : 1;
						const scale_y = end_pos.height ? start_pos.height / end_pos.height : 1;

						// custom properties passed to keyframe animation
						ele.style.setProperty('--dx', `${x_diff}px`);
						ele.style.setProperty('--dy', `${y_diff}px`);
						ele.style.setProperty('--sx', `${scale_x}`);
						ele.style.setProperty('--sy', `${scale_y}`);

						// initial transform prevents single-frame visual jumps before keyframe evaluation
            			ele.style.transform = `translate(${x_diff}px, ${y_diff}px) scale(${scale_x}, ${scale_y})`;
					}

					else {

						// temporarily remove rotations so bounding rects measure in pure unrotated layout space
						origin.style.transform = 'none';
						destination.style.transform = 'none';

						origin.appendChild(ele);
						const x0 = ele.getBoundingClientRect().left;
						const y0 = ele.getBoundingClientRect().top;

						destination.appendChild(ele);
						if (orientation === 'rotate') { ele.style.transform = 'rotate(90deg)'; }
						const x1 = ele.getBoundingClientRect().left;
						const y1 = ele.getBoundingClientRect().top;
						origin.appendChild(ele);

						if (orientation === 'rotate') { ele.style.transform = ''; }

						if (adjust === 1) {
							ele.style.setProperty('--dx', (y1 - y0) + 'px');
							ele.style.setProperty('--dy', `calc(${x1 - x0}px + .27vw)`);
						} else if (adjust === 2) {
							ele.style.setProperty('--dx', (y1 - y0) + 'px');
							ele.style.setProperty('--dy', (x0 - x1) + 'px');
						} else if (adjust === 3) {
							ele.style.setProperty('--dx', (x1 - x0) + 'px');
							ele.style.setProperty('--dy', (y1 - y0) + 'px');
						} else if (adjust === 4) {
							ele.style.setProperty('--dx', (y1 - y0 - 10) + 'px');
							ele.style.setProperty('--dy', (y1 - y0) + 'px');
						} else if (adjust === 5) {
							ele.style.setProperty('--dx', (x0 - x1) + 'px');
							ele.style.setProperty('--dy', (y1 - y0) + 'px');	                	
						} else if (adjust === 6) {
							ele.style.setProperty('--dx', (y0 - y1) + 'px');
							ele.style.setProperty('--dy', (x0 - x1) + 'px');
						} else {
							ele.style.setProperty('--dx', (x1 - x0) + 'px');
							ele.style.setProperty('--dy', (y1 - y0) + 'px');
						}

						// restore the original transforms back to the containers
						origin.style.transform = '';
						destination.style.transform = '';
					}   

					return {
						'stacking_context_root': stacking_context_root,
						'origin': origin,
						'ele_original_zIndex_inline': ele_original_zIndex_inline,
					};
	            }

	            const afterAnimation = (...args) => {

					const before_result = args[args.length-1];
					const { stacking_context_root, origin, ele_original_zIndex_inline } = before_result;
					const ele = args[0];
					const destination = args[1];
					const offset_method = args[4];

	                destination.appendChild(ele);

					ele.style.zIndex = ele_original_zIndex_inline;

					// guard against race condition from recording root_original_zIndex when several calls are firing concurrently
					const root_tracker = this.active_zIndex_map.get(stacking_context_root);
					if (root_tracker) {
						root_tracker.count--;

						if (root_tracker.count === 0) {
							stacking_context_root.style.zIndex = root_tracker.original_zIndex;
							this.active_zIndex_map.delete(stacking_context_root);
						}
					}

					if (origin !== stacking_context_root) {
						const origin_tracker = this.active_zIndex_map.get(origin);
						if (origin_tracker) {
							origin_tracker.count--;

							if (origin_tracker.count === 0) {
								origin.style.zIndex = origin_tracker.original_zIndex;
								this.active_zIndex_map.delete(origin);
							}
						}
					}

					if (offset_method) {
						// Restore native layout styles and clean up animation custom properties
						ele.style.transform = '';
						ele.style.removeProperty('--dx');
						ele.style.removeProperty('--dy');
						ele.style.removeProperty('--sx');
						ele.style.removeProperty('--sy');
						ele.style.removeProperty('--rot');
						ele.style.removeProperty('--start-rot');
						ele.style.removeProperty('--end-rot');

						dojo.setStyle(ele, {
							'top': '',
							'left': '',
							'width': '',
							'height': ''
						});
					}
	            };

	            const func = {
	                before: beforeAnimation,
	                after: afterAnimation
	            }

	            return func;
	        },

	        animationPromise: function(ele, class_name, type, func=null, destroy=false, remove_class=false, ...params) {

	            return new Promise(resolve => {
					let before_result = {};
	                if (func && 'before' in func) {
						before_result = func.before(...params);
					}

	                if (type === 'anim') {
	                    // fallback: if the animation can't run or its end never arrives, settle anyway (with a warning)
	                    // through the normal completion path, instead of leaving the caller waiting forever
	                    let settled = false;
	                    let check_frame = null;
	                    let cancel_frame = null;
	                    let backstop = null;
	                    const had_class = ele.classList.contains(class_name);

	                    const complete = (keep_detached) => {
	                        if (settled) { return; }
	                        settled = true;
	                        cancelAnimationFrame(check_frame);
	                        cancelAnimationFrame(cancel_frame);
	                        clearTimeout(backstop);
	                        ele.removeEventListener('animationcancel', onAnimationCancel);
	                        document.removeEventListener('visibilitychange', onVisible);
	                        const old_parent = ele.parentNode;
	                        const old_next = ele.nextSibling;

	                        if (func && 'after' in func) {
								const after_args = [...params, before_result];
								func.after(...after_args);
							}
	                        // an element that was removed from the document stays removed: after() still runs its cleanup
	                        // (z-index map, styles), but the element is put back where it was instead of at its destination
	                        if (keep_detached && ele.parentNode !== old_parent) {
	                            if (old_parent) { old_parent.insertBefore(ele, old_next && old_next.parentNode === old_parent ? old_next : null); }
	                            else { ele.remove(); }
	                        }
	                        if (remove_class) { ele.classList.remove(class_name); }
	                        ele.removeEventListener('animationend', afterAnimationCb);
	                        if (destroy) { ele.remove(); }
	                        resolve();
	                    };
	                    const afterAnimationCb = () => complete(false);

	                    // CSS animations still to come on the element or its descendants (animationend bubbles up from them)
	                    const liveAnimations = () => ele.getAnimations({ subtree: true }).filter(anim =>
	                        (typeof CSSAnimation === 'undefined' || anim instanceof CSSAnimation)
	                        && (anim.pending || anim.playState === 'running'));

	                    const isRendered = () => ele.checkVisibility ? ele.checkVisibility() : ele.getClientRects().length > 0;

	                    const fallback = (reason) => {
	                        if (settled) { return; }
	                        const path = [];
	                        for (let node = ele; node && path.length < 4; node = node.parentElement) {
	                            if (node.id) { path.unshift(`#${node.id}`); break; }
	                            const classes = Array.from(node.classList).filter(c => c !== class_name).slice(0, 2);
	                            path.unshift(node.tagName.toLowerCase() + classes.map(c => `.${c}`).join(''));
	                        }
	                        const gamestate = game.gamedatas && game.gamedatas.gamestate;
	                        const title = document.getElementById('pagemaintitletext');
	                        console.warn(`[FA animation fallback] ${reason} | element: ${path.join(' > ')} | class: ${class_name}`
	                            + ` | state: ${gamestate ? gamestate.name : '?'} | title: "${title ? title.textContent.trim() : ''}"`);
	                        complete(!ele.isConnected);
	                    };

	                    // timeout backstop: what's left of the running animations (delay included) plus 1s
	                    const armBackstop = () => {
	                        let remaining = 0;
	                        for (const anim of liveAnimations()) {
	                            remaining = Math.max(remaining, anim.effect.getComputedTiming().endTime - (anim.currentTime || 0));
	                        }
	                        if (!isFinite(remaining)) { return; } // an infinite animation never ends; no backstop
	                        const delay = Math.round(remaining) + 1000;
	                        backstop = setTimeout(() => {
	                            if (document.hidden) { document.addEventListener('visibilitychange', onVisible); }
	                            else {
	                                const detail = !ele.isConnected ? ' (element removed)' : (!isRendered() ? ' (element hidden)' : '');
	                                fallback(`no animationend within ${delay} ms${detail}`);
	                            }
	                        }, delay);
	                    };

	                    // a hidden tab holds animation events back: re-arm once it's visible again instead of cutting the animation short
	                    const onVisible = () => {
	                        if (document.hidden || settled) { return; }
	                        document.removeEventListener('visibilitychange', onVisible);
	                        armBackstop();
	                    };

	                    const checkAnimation = () => {
	                        if (settled) { return; }
	                        if (!ele.isConnected) { fallback('element is not in the document'); }
	                        else if (!isRendered()) { fallback('element or an ancestor is not rendered (display:none)'); }
	                        else if (liveAnimations().length === 0) {
	                            fallback(had_class ? 'class was already present and no animation is running' : 'no animation started');
	                        }
	                        else { armBackstop(); }
	                    };

	                    // a cancel (also one bubbling up from a descendant) only settles once nothing is left running
	                    const onAnimationCancel = () => {
	                        cancelAnimationFrame(cancel_frame);
	                        cancel_frame = requestAnimationFrame(() => {
	                            if (!settled && (!ele.isConnected || !isRendered() || liveAnimations().length === 0)) {
	                                fallback(ele.isConnected ? 'animation cancelled' : 'animation cancelled (element removed)');
	                            }
	                        });
	                    };

	                    ele.addEventListener('animationend', afterAnimationCb);
	                    ele.classList.add(class_name);

	                    // checked one frame later, after the caller has finished placing and showing things
	                    if (typeof ele.getAnimations === 'function') {
	                        ele.addEventListener('animationcancel', onAnimationCancel);
	                        check_frame = requestAnimationFrame(checkAnimation);
	                    }

	                } else if (type ==='trans') {
	                    const afterTransitionCb = () => {
	                        if (func && 'after' in func) { func.after(...params, before_result); }
	                        if (remove_class) { ele.classList.remove(class_name); }
	                        ele.removeEventListener('transitionend', afterTransitionCb);
	                        if (destroy) { ele.remove(); }
	                        resolve();
	                    };

	                    ele.addEventListener('transitionend', afterTransitionCb);
	                    ele.classList.add(class_name);

	                } else { throw new Error('type must be anim or trans') }
	            });
	        },

			getStackingContextRoot: function(origin, destination) {
				// find the lowest common ancestor
				const origin_ancestors = new Set();
				let current = origin.parentElement;

				while (current) {
					origin_ancestors.add(current);
					current = current.parentElement;
				}

				let common_ancestor = null;
				current = destination.parentElement;

				while (current) {
					if (origin_ancestors.has(current)) {
						common_ancestor = current;
						break;
					}
					current = current.parentElement;
				}

				if (!common_ancestor || common_ancestor === origin) { return origin; }

				// find the direct child of the lowest common ancestor that is ancestor to origin
				let direct_child = origin;
				while (direct_child.parentElement && direct_child.parentElement !== common_ancestor) {
					direct_child = direct_child.parentElement;
				}
				return direct_child;
			},

	        // end animations

			// mutation observer callbacks
			checkTitlebarSize: function(mutation_list, observer) {

				if (mutation_list.some(mutation => mutation.type === 'childList')) { game.utils.resizeTitlebar(); }
			},

			resizeTitlebar: function() {
				// // 1. THROTTLE: If a frame is already scheduled, let it run.
				// // Do NOT cancel it. This ensures the resize happens on the very next frame,
				// // rather than waiting for a burst of events to finish.
				// if (this._resizeTitlebarTimer) return;

				// // 2. SCHEDULE: Run the logic in the next animation frame.
				// this._resizeTitlebarTimer = window.requestAnimationFrame(() => {
				// 	this._resizeTitlebarTimer = null; // Reset timer

				// 	const parent = $('maintitlebar_content');
				// 	const main_msg = $('pagemaintitletext');
					
				// 	// Safety check: ensure elements exist before running
				// 	if (!parent || !main_msg) return;

				// 	const button_example = document.querySelector('#generalactions > .bgabutton');
					
				// 	// Safety check for next table button
				// 	const active_btn = document.querySelector('#go_to_next_table_active_player');
				// 	const inactive_btn = document.querySelector('#go_to_next_table_inactive_player');
					
				// 	let next_table_button = null;
				// 	if (inactive_btn && inactive_btn.style.display === 'none' && active_btn) {
				// 		next_table_button = active_btn;
				// 	} else if (inactive_btn) {
				// 		next_table_button = inactive_btn;
				// 	}

				// 	// If vital elements are missing, abort to prevent errors
				// 	if (!next_table_button) return;

				// 	const next_table_margin = next_table_button.style.marginLeft ? Number(next_table_button.style.marginLeft.slice(0, -2)) : 0;

				// 	// --- RESET PHASE ---
				// 	main_msg.style.fontSize = '';
				// 	next_table_button.style.marginLeft = '0px';
				// 	parent.querySelectorAll('.bgabutton').forEach(ele => {
				// 		ele.style.padding = '';
				// 		ele.style.marginLeft = '';
				// 		ele.style.fontSize = '';
				// 	});

				// 	// --- MEASURE PHASE ---
				// 	let children_width = 0;
					
				// 	// Helper to safely get width including margins
				// 	const getOuterWidth = (el) => {
				// 		if (!el) return 0;
				// 		const style = window.getComputedStyle(el);
				// 		// Handle hidden elements gracefully
				// 		if (style.display === 'none') return 0;
				// 		return el.getBoundingClientRect().width 
				// 			+ (parseFloat(style.marginLeft) || 0) 
				// 			+ (parseFloat(style.marginRight) || 0);
				// 	};

				// 	const child_list = parent.firstElementChild ? parent.firstElementChild.children : [];

				// 	for (const child of child_list) {
				// 		if (child.id != 'not_playing_help' && child.id != 'generalactions') {
				// 			children_width += getOuterWidth(child);
				// 		}
				// 	}
					
				// 	const general_actions = $('generalactions');
				// 	if (general_actions) {
				// 		for (const child of general_actions.children) {
				// 			children_width += getOuterWidth(child);
				// 		}
				// 	}

				// 	children_width += getOuterWidth(active_btn);
				// 	children_width += getOuterWidth(inactive_btn);
					
				// 	const parent_width = parent.getBoundingClientRect().width;
				// 	if (parent_width === 0) return; // Prevent division by zero if parent is hidden

				// 	let percentage = Math.round((children_width / parent_width) * 100);
				// 	const font_min = document.querySelector('.mobile_version') ? 10 : 14;

				// 	if (document.querySelector('.mobile_version') && percentage > 97) {
				// 		const first_icon = document.querySelector('.requirement_wrap');
				// 		if (first_icon && !document.querySelector('#titlebar_line_break')) {
				// 			first_icon.insertAdjacentHTML('beforebegin', '<div id="titlebar_line_break"></div>');
				// 		}
				// 	}

				// 	let button_padding, button_margin, button_font_size, button_ninety_five;
					
				// 	// Safety Brake: Max 20 loops to prevent browser freeze if logic fails
				// 	let safety_loop_count = 0; 

				// 	while (percentage > 80 && safety_loop_count < 20) {
				// 		safety_loop_count++;
						
				// 		const main_msg_style = window.getComputedStyle(main_msg);
				// 		const msg_font_size = parseFloat(main_msg_style.fontSize);
				// 		const msg_ninety_five = msg_font_size * 0.95;

				// 		if (button_example) {
				// 			const btn_style = window.getComputedStyle(button_example);
				// 			button_padding = parseFloat(btn_style.paddingLeft);
				// 			button_margin = parseFloat(btn_style.marginLeft);
				// 			button_font_size = parseFloat(btn_style.fontSize);
				// 			button_ninety_five = button_font_size * 0.95;
				// 		}

				// 		if (msg_ninety_five > font_min) {
				// 			const width_before = main_msg.getBoundingClientRect().width;
				// 			main_msg.style.fontSize = `${msg_ninety_five}px`;
				// 			const width_after = main_msg.getBoundingClientRect().width; 
				// 			children_width -= (width_before - width_after);
				// 			percentage = Math.round((children_width / parent_width) * 100);
				// 		}
				// 		else if (button_example && button_font_size > font_min) {
				// 			// Batch button updates to minimize thrashing
				// 			const buttons_general = document.querySelectorAll('#generalactions > .bgabutton');
				// 			const buttons_next = document.querySelectorAll('#gotonexttable_wrap > .bgabutton');
							
				// 			const resizeButtons = (nodeList) => {
				// 				nodeList.forEach(ele => {
				// 					const w_before = ele.getBoundingClientRect().width;
				// 					ele.style.fontSize = `${button_ninety_five}px`;
				// 					const w_after = ele.getBoundingClientRect().width;
				// 					children_width -= (w_before - w_after);
				// 				});
				// 			};

				// 			resizeButtons(buttons_general);
				// 			resizeButtons(buttons_next);
							
				// 			percentage = Math.round((children_width / parent_width) * 100);
				// 		}
				// 		else if (button_example && button_padding > 3) {
				// 			parent.querySelectorAll('.bgabutton').forEach(ele => {
				// 				ele.style.padding = `6px ${button_padding - 3}px`;
				// 				children_width -= 6;
				// 			});
				// 			percentage = Math.round((children_width / parent_width) * 100);
				// 		}
				// 		else if (next_table_margin > -50) {
				// 			next_table_button.style.marginLeft = '-50px';
				// 			children_width -= 50; 
				// 			percentage = Math.round((children_width / parent_width) * 100);
				// 		}
				// 		else if (button_example && button_margin > 2) {
				// 			parent.querySelectorAll('.bgabutton').forEach(ele => {
				// 				ele.style.marginLeft = `${button_margin - 2.5}px`;
				// 				children_width -= 2.5;
				// 			});
				// 			percentage = Math.round((children_width / parent_width) * 100);
				// 		}
				// 		else { 
				// 			break; 
				// 		}
				// 	}
				// });
			},

			delay: function(ms) {
				return new Promise(function(resolve) {
					setTimeout(resolve, ms);
				});
			},

			getZIndex: function(ele) {
				const computed_style = window.getComputedStyle(ele);
				const z_index_val = computed_style.getPropertyValue('z-index');
				return !isNaN(parseInt(z_index_val)) ? Number(z_index_val) : 0;
			},

			showHideAssetBoard: function(evt) {
				const button_ele = evt.currentTarget;
				const character_ele = button_ele.parentElement;

				if (button_ele.classList.contains('board_off')) {
					const character_num = character_ele.id.slice(-2).replace(/^\D+/g, '');
					const character = game.gamedatas.characters[character_num];
					const ab_pos = character['ab_x_y'];
					const asset_board = dojo.place(game.bga.gameui.format_block('jstpl_asset_board', {
						player : 0,
						character : character['name'],
						abX : ab_pos[0],
						abY : ab_pos[1],
					}), character_ele);
					asset_board.classList.add('character_select');
					button_ele.innerHTML = _('Hide Asset Board');
					button_ele.classList.remove('board_off');
					button_ele.classList.add('board_on');
				}
				else if (button_ele.classList.contains('board_on')) {
					character_ele.querySelector('.character_select').remove();
					button_ele.innerHTML = _('Show Asset Board');
					button_ele.classList.remove('board_on');
					button_ele.classList.add('board_off');
				}
			},

			resizeHand: function(asset_or_token='', added_to_hand=[]) {

				if (!game.bga.players.isCurrentPlayerSpectator()) {
			
					const assets_wrap = $('assets_wrap');
					const hand_ratio = $('hand_ratio');
					const old_card_eles = dojo.query('#assets_wrap .asset');
					const new_cards = asset_or_token === 'asset' ? [...added_to_hand] : [];
					const old_token_eles = [...dojo.query('#assets_wrap .summit_beta'), ...dojo.query('#assets_wrap .symbol_token')];
					const new_token = asset_or_token === 'token' ? 1 : 0;
					const card_sum = old_card_eles.length + new_cards.length;
					const token_num = old_token_eles.length + new_token;
			
					// add new cards to hand and order all cards in hand
					const old_cards = [];
					for (let ele of old_card_eles) {
						const id = ele.id.slice(-3).replace(/^\D+/g, '');
						const arg = game.gamedatas.asset_identifier[id];
						const type = this.getAssetType(arg);
						old_cards.push([id, type]);
					}
			
					for (let i=0; i<=new_cards.length-1; i++) {
						const id = new_cards[i];
						const arg = game.gamedatas.asset_identifier[id];
						const type = this.getAssetType(arg);
						new_cards[i] = [id, type];
					}
			
					const all_cards = new_cards.slice();
					if (old_cards.length > 0) { old_cards.map(card => all_cards.push(card)); }
					all_cards.sort((a, b) => a[0] - b[0]);
					const type_list = all_cards.map(array => array[1]);
					const type_counts = { 'gear': 0, 'face': 0, 'crack': 0, 'slab': 0 };
					type_list.forEach((type) => { type_counts[type] = (type_counts[type]) + 1; });
					let gear = 1;
					let face = type_counts['gear']+1;
					let crack = face + type_counts['face'];
					let slab = crack + type_counts['crack'];
			
					const old_card_slots = [], new_card_slots = {};
			
					for (let card of all_cards) {
						let slot;
						switch (card[1]) {
							case 'gear': slot = gear; gear++; break;
							case 'face': slot = face; face++; break;
							case 'crack': slot = crack; crack++; break;
							case 'slab': slot = slab; slab++; break;
						}
						if (old_cards.includes(card)) { old_card_slots.push([card[0], slot]); }
						else if (new_cards.includes(card)) { new_card_slots[card[0]] = slot; }
					}
			
					for (let i=1; i<=card_sum; i++) {
						if (!$(`hand_asset_${i}`)) {
							dojo.place(`<div id="hand_asset_${i}" class="hand_asset_wrap" style="z-index: ${i};"></div>`, 'assets_wrap');
						}
					}
					for (const card of old_card_slots) {
						const card_ele = $(`asset_card_${card[0]}`);
						const slot = $(`hand_asset_${card[1]}`);
						if (card_ele && slot) { // Add checks if elements exist
							slot.appendChild(card_ele);
						}
					}
			
					// if token is added, add new slot and return token slot number
					for (let i=1; i<=token_num; i++) {
						if (!$(`hand_token_${i}`)) {
							const wrapper = dojo.place(`<div id="hand_token_${i}" class="hand_token_wrap" style="z-index: ${i+card_sum}"></div>`, 'assets_wrap');
						}
					}

					let new_token_slot = null;
					if (new_token) {
						// 1. Establish the priority order: IDs (Summit Beta) first, then Types (Symbols)
						const hand_tokens_order = this.getHandSummitBetaTokens(true);
						const symbol_tokens = game.gamedatas.hand_symbol_tokens;
						for (const [symbol, num] of Object.entries(symbol_tokens)) {
							for (let i = 1; i <= num; i++) { hand_tokens_order.push(symbol); }
						}

						// 2. Grab all potential token elements from the DOM
						const current_elements = [...dojo.query('#assets_wrap .summit_beta'), ...dojo.query('#assets_wrap .symbol_token')];
						const claimed_ids = []; // Track elements we've already moved

						for (let i = 1; i <= token_num; i++) {
							const slot = $(`hand_token_${i}`);
							const target = hand_tokens_order[i - 1];
							let token_ele = null;

							// 3. Identification Logic
							if (typeof target === 'number' || !isNaN(target)) {
								// Summit Beta: Find by specific ID
								token_ele = current_elements.find(el => el.id === `summit_beta_${target}`);
							} else {
								// Symbol Token: Find by partial ID or class, ensuring we haven't used this specific DOM node yet
								token_ele = current_elements.find(el => {
									const isMatch = el.id.includes(target) || el.classList.contains(target);
									return isMatch && !claimed_ids.includes(el.id);
								});
							}

							if (token_ele) {
								// 4. Perform the move
								claimed_ids.push(token_ele.id);
								if (slot.firstElementChild !== token_ele) {
									slot.appendChild(token_ele); 
								}
							} else if (!new_token_slot) {
								// 5. This slot is empty and no element exists for it yet -> Animation Target
								new_token_slot = slot;
							}
						}
					}
			
					let card_j = 1;
					// upon cards or tokens leaving hand
					if (new_cards.length === 0 && asset_or_token === '') {
						const existing_card_wraps = dojo.query('.hand_asset_wrap');
						const current_card_ids_in_dom = dojo.query('#assets_wrap .asset').map(ele => ele.id.slice(-3).replace(/^\D+/g, '')); // Get current card IDs in DOM
						for (let i = 0; i < existing_card_wraps.length; i++) {
							// check if the wrap contains a card that is still in the hand
							if (existing_card_wraps[i].firstChild && current_card_ids_in_dom.includes(existing_card_wraps[i].firstChild.id.slice(-3).replace(/^\D+/g, ''))) {
								existing_card_wraps[i].id = `hand_asset_${card_j}`;
								existing_card_wraps[i].style.zIndex = card_j;
								card_j++;
							} else {
								// if the wrap is empty or contains a card no longer in hand, remove it
								existing_card_wraps[i].remove();
							}
						}
						// remove any wraps that might be left over if logic above wasn't perfect (edge case)
						dojo.query('.hand_asset_wrap').forEach((wrap, index) => {
						    if (index >= card_sum) { wrap.remove(); }
						});
					}
			
			
					if (new_token === 0 && asset_or_token === '') {
						const existing_token_wraps = dojo.query('.hand_token_wrap');
						let token_j = 1;
						const current_token_eles_in_dom = [...dojo.query('#assets_wrap .summit_beta'), ...dojo.query('#assets_wrap .symbol_token')];
						for (let i = 0; i < existing_token_wraps.length; i++) {
							// check if the wrap contains a token that is still in the hand (assuming tokens are also direct children here)
							if (existing_token_wraps[i].firstChild && current_token_eles_in_dom.includes(existing_token_wraps[i].firstChild)) {
								existing_token_wraps[i].id = `hand_token_${token_j}`;
								existing_token_wraps[i].style.zIndex = card_j-1 + token_j;
								token_j++;
							} else {
								existing_token_wraps[i].remove();
							}
						}
						// remove any wraps that might be left over
						dojo.query('.hand_token_wrap').forEach((wrap, index) => {
						    if (index >= token_num) { wrap.remove(); }
						});
					}
			
					// ensure tokens are appended last in assets_wrap
					dojo.query('.hand_token_wrap').forEach(ele => {
						assets_wrap.appendChild(ele);
					});
			
					// set height of hand_ratio
					// Recalculate hand_bottom based on all current wraps
					let current_hand_wraps = dojo.query('.hand_asset_wrap, .hand_token_wrap'); // Get both types of wraps

					// place temp card if hand is empty but player has personal objectives
					const personal_objective = $('personal_objective_1_wrap').firstElementChild;
					let temp_asset;
					if (current_hand_wraps.length === 0 && personal_objective) {
						temp_asset = dojo.place(
							`<div id="hand_asset_1" class="hand_asset_wrap">
								<div id="deck_temp_1" class="asset deck_temp"></div>
							</div>`
						, 'assets_wrap');
						current_hand_wraps.push(temp_asset);
					}

					let hand_bottom_px = null;
					let assets_wrap_top_px = assets_wrap.getBoundingClientRect().top;
			
					for (let wrap of current_hand_wraps) {
						 const wrap_bottom_viewport = wrap.getBoundingClientRect().bottom;
						 const wrap_bottom_relative_to_container = wrap_bottom_viewport - assets_wrap_top_px;
						 if (hand_bottom_px === null || wrap_bottom_relative_to_container > hand_bottom_px) {
							  hand_bottom_px = wrap_bottom_relative_to_container;
						  }
					}
			
					let height_px = hand_bottom_px || 0; // If no wraps, height is 0
			
					if (height_px >= 0) { // Ensure height is non-negative
						const width_px = hand_ratio.getBoundingClientRect().width;
						hand_ratio.style.aspectRatio = `${width_px} / ${height_px}`;
					} else {
						hand_ratio.style.aspectRatio = 'auto';
					}

					// clean up temp asset
					if (temp_asset) { temp_asset.remove(); }
			
					if (asset_or_token === 'asset') { return new_card_slots; }
					else if (asset_or_token === 'token') { return new_token_slot; }
				}
			},

			convertPxToVmin: function(px) {

				const viewport_min = Math.min(window.innerHeight, window.innerWidth);
				const vmin = (px / viewport_min) * 100;
				return vmin;
			},
			
			convertVmaxToPx: function(vmax) {

				const viewport_width = window.innerWidth;
				const viewport_height = window.innerHeight;
				const larger_dimension = Math.max(viewport_width, viewport_height);
				return (vmax / 100) * larger_dimension;
			},

			convertVminToPx: function(vmin) {

				const viewport_width = window.innerWidth;
				const viewport_height = window.innerHeight;
				const smaller_dimension = Math.min(viewport_width, viewport_height);
				return (vmin / 100) * smaller_dimension;
			},

			clicksOff: function(type='default') {

				if ($('button_undo')) {
					this.button_undo = true;
					$('button_undo').remove();
				}

				switch (type) {

					case 'hard_off':
						document.querySelectorAll('.selectable').forEach(ele => {
							this.selectables.push(ele);
							ele.classList.remove('selectable');
						});
						document.querySelectorAll('.selectable_token').forEach(ele => {
							this.selectable_tokens.push(ele);
							ele.classList.remove('selectable_token');
						});
						document.querySelectorAll('.selectable_skill').forEach(ele => {
							if (!ele.classList.contains('disable_for_risk_resolution')) {
								this.selectable_skills.push(ele);
								ele.classList.remove('selectable_skill');
							}
						});
						document.querySelectorAll('.selectable_wrap').forEach(ele => {
							this.selectable_wraps.push(ele);
							ele.classList.remove('selectable_wrap');
						});
						document.querySelectorAll('.gear_token_border').forEach(ele => {
							this.selectable_gears.push(ele);
							ele.style.border = 'none';
							ele.style.top = '13%';
							ele.style.left = '14%';
						});
						const confirm_button = document.getElementById('confirm_button');
						if (confirm_button && !confirm_button.classList.contains('disabled')) {
							confirm_button.classList.add('disabled');
							this.confirm_button = true;
						}
						const confirm_requirements_button = document.getElementById('confirm_requirements_button');
						if (confirm_requirements_button && !confirm_requirements_button.classList.contains('disabled')) {
							confirm_requirements_button.classList.add('disabled');
							this.confirm_requirements_button = true;
						}
						const risk_button = document.getElementById('risk_it_button');
						if (risk_button && !risk_button.classList.contains('disabled')) {
							risk_button.classList.add('disabled');
							this.risk_button = true;
						}
						const trade_button = document.getElementById('trade_button');
						if (trade_button && !trade_button.classList.contains('disabled')) {
							trade_button.classList.add('disabled');
							this.trade_button = true;
						}
						const rest_button = document.getElementById('rest_button');
						if (rest_button && !rest_button.classList.contains('disabled')) {
							rest_button.classList.add('disabled');
							this.rest_button = true;
						}
						const continue_button = document.getElementById('continue_button');
						if (continue_button && !continue_button.classList.contains('disabled')) {
							continue_button.classList.add('disabled');
							this.continue_button = true;
						}
						this.token_buttons = [];
						if (document.querySelector('.token_button')) {
							document.querySelectorAll('.token_button').forEach(button => {
								if (!button.classList.contains('disabled')) {
									button.classList.add('disabled');
									this.token_buttons.push(button); 
								}
							});
						}
					
					case 'default':
						document.querySelectorAll('.cursor').forEach(ele => {

							this.clicks.push(ele);
							ele.style.pointerEvents = 'none';
						});
						break;

					case 'pitches':
						document.querySelectorAll('.available_pitch').forEach(ele => {
							const pitch_click = ele.nextElementSibling.nextElementSibling;
							this.selectable_pitches.push(pitch_click);
							pitch_click.style.pointerEvents = 'none';
						});
						break;
				}
			},

			clicksOn: function(type) {

				if (this.button_undo) {
					game.bga.gameui.addActionButton('button_undo', _('Undo<br>Climbing Card'), () => game.onUndoClimbingCard(), undefined, undefined, 'red');
					this.button_undo = false;
				}

				for (const ele of this.clicks) { ele.style.pointerEvents = ''; }
				this.clicks = [];

				switch (type) {
					case 'hard_on':
						for (const ele of this.selectables) { ele.classList.add('selectable'); }
						for (const ele of this.selectable_tokens) { ele.classList.add('selectable_token'); }
						for (const ele of this.selectable_skills) { ele.classList.add('selectable_skill'); }
						for (const ele of this.selectable_wraps) { ele.classList.add('selectable_wrap'); }
						for (const ele of this.selectable_gears) {
							ele.style.border = '';
							ele.style.top = '';
							ele.style.left = '';
						}
						this.selectables = [];
						this.selectable_tokens = [];
						this.selectable_skills = [];
						this.selectable_wraps = [];
						this.selectable_gears = [];

						if (this.confirm_button) {
							document.getElementById('confirm_button').classList.remove('disabled');
							delete this.confirm_button;
						}
						if (this.confirm_requirements_button) {
							document.getElementById('confirm_requirements_button').classList.remove('disabled');
							delete this.confirm_requirements_button;
						}
						if (this.risk_button) {
							document.getElementById('risk_it_button').classList.remove('disabled');
							delete this.risk_button;
						}
						if (this.trade_button) {
							document.getElementById('trade_button').classList.remove('disabled');
							delete this.trade_button;
						}
						if (this.rest_button) {
							document.getElementById('rest_button').classList.remove('disabled');
							delete this.rest_button;
						}
						if (this.continue_button) {
							document.getElementById('continue_button').classList.remove('disabled');
							delete this.continue_button;
						}
						if (this.token_buttons) {
							this.token_buttons.forEach(button => {
								if (button) { button.classList.remove('disabled'); }
							});
							delete this.token_buttons;
						}
						break;

					case 'pitches':
						for (const ele of this.selectable_pitches) { ele.style.pointerEvents = ''; }
						this.selectable_pitches = [];
						break;
				}
			},

	        handCount: function(player_id, hand_count) {
	            $(`hand_num_${player_id}`).innerHTML = hand_count;
				game.gamedatas.hand_count[player_id] = hand_count;
	        },

	        // Tooltips

	        getTooltipForLog: function(item, type) {

	            switch(type) {
	                case 'asset':
	                	this.log_span_num++;
	                    const asset_title = game.gamedatas['asset_cards'][item]['description'];
	                    return game.bga.gameui.format_block('jstpl_log_item', {
	                    		num: this.log_span_num,
	                            item_key: item,
	                            item_type: 'asset_tt',
	                            item_name: asset_title,
	                    });

	                case 'pitch':
	                	this.log_span_num++;
	                    const pitch_title = game.gamedatas['pitches'][item]['description'];
	                    return game.bga.gameui.format_block('jstpl_log_item', {
	                    		num: this.log_span_num,
	                            item_key: item,
	                            item_type: 'pitch_tt',
	                            item_name: pitch_title,
	                    });

	                case 'climbing':
	                	this.log_span_num++;
	                	const climbing_title = game.gamedatas['climbing_cards'][item]['description'];
	                	return game.bga.gameui.format_block('jstpl_log_item', {
	                			num: this.log_span_num,
	                			item_key: item,
	                			item_type: 'climbing_tt',
	                			item_name: climbing_title,
	                	});

	                case 'summit_beta':
	                	this.log_span_num++;
	                	const summit_beta_title = game.gamedatas['summit_beta_tokens'][item]['description'];
	                	return game.bga.gameui.format_block('jstpl_log_item', {
	                			num: this.log_span_num,
	                			item_key: item,
	                			item_type: 'summit_beta_tt',
	                			item_name: summit_beta_title,
	                	});

					case 'personal_objective':
						this.log_span_num++;
						const personal_objective_title = game.gamedatas['personal_objectives'][item]['description'];
						return game.bga.gameui.format_block('jstpl_log_item', {
								num: this.log_span_num,
								item_key: item,
								item_type: 'personal_objective_tt',
								item_name: personal_objective_title,
						});
	            }
	        },

	        assetTooltip: function(ele, card_type) {
	        	const card = game.gamedatas.asset_cards[card_type];
	            const bg_pos = card['x_y'];
				let skill = dojo.string.substitute("${skill}", { skill: card['skill'] });
				if (skill !== 'gear') { skill += ' skill'; }
				const description = dojo.string.substitute("${description}", { description: card['description'] });
	            const html = `<div style="margin-bottom: 5px; display: inline;"><strong>${description}</strong></div>
	                          <span style="font-size: 12px; margin-left: 5px;">${skill}</span>
	                          <div class="asset asset_tt" style="background-position: -${bg_pos[0]}% -${bg_pos[1]}%; margin-bottom: 5px;"></div>`;
	            game.bga.gameui.addTooltipHtml(ele, html, 1000);
	        },

	        pitchTooltip: function(ele, pitch_type, tokens=false, rope_order) {
	        	const pitch = game.gamedatas.pitches[pitch_type];
	            const bg_pos = pitch['x_y'];
				const description = dojo.string.substitute("${description}", { description: pitch['description'] });
				const type = dojo.string.substitute("${type}", { type: pitch['type_description'] });
	            let skill_tokens = '';

	            if (tokens) {
	            	for (const token of tokens) {
	            		let clone = token.cloneNode(true);
	            		clone.classList.add('pitch_token_wrapper_tt');
						if (rope_order) { clone.classList.add('with_rope_order'); }
	            		skill_tokens += clone.outerHTML;
	            	}
	            }
	            const html = `<div style="margin-bottom: 5px;"><strong>${description}</strong></div>
	                          <div class="pitch pitch_tt" style="background-position: -${bg_pos[0]}% -${bg_pos[1]}%; margin-bottom: 5px;">
	                          ${skill_tokens}</div>
	                          <div> Type: ${type} / Value: ${game.gamedatas.pitches[pitch_type]['value']}</div>
							  <br><div class="rope_order">${rope_order}</div>`;
	            game.bga.gameui.addTooltipHtml(ele, html, 1000);
	        },

			getSkillTokens: function(pitch_num) {
				let skill_tokens = [];
                if (Object.keys(game.gamedatas.pitch_asset_tokens).includes(pitch_num)) {
                    let i = 1;
                    for (const type of game.gamedatas.pitch_asset_tokens[pitch_num]) {
                        const token = document.createElement('div');
                        token.innerHTML = `<div id="${pitch_num}_token_wrapper" class="pitch_token_wrapper"><div class="${type}_token symbol_token"></div></div>`;
                        if ([2,3].includes(i)) { token.firstElementChild.classList.add(`pitch_token_wrapper_${i}`); }
                        skill_tokens.push(token.firstElementChild);
                        i++;
                    }
                }
				return skill_tokens;
			},

			getRopeOrder: function(pitch_num) {
				const rope_hub = $(`pitch_${pitch_num}_rope`);
                let rope_order = '';
                let rope_ids = [];
                if (rope_hub.children.length > 0) {
                    for (let child of rope_hub.children) {
                        const player_id_match = /rope_wrapper_(\d+)_(\d)/;
						const rope_wrapper = child.classList.contains('rope_wrapper') ? child : child.firstElementChild;
                        const player_id = rope_wrapper.id.match(player_id_match)[1];
                        if (rope_wrapper.classList.contains('climber_1')) { rope_ids[0] = player_id; }
                        else if (rope_wrapper.classList.contains('climber_2')) { rope_ids[1] = player_id; }
                        else if (rope_wrapper.classList.contains('climber_3')) { rope_ids[2] = player_id; }
                        else if (rope_wrapper.classList.contains('climber_4')) { rope_ids[3] = player_id; }
						else if (rope_wrapper.classList.contains('climber_5')) { rope_ids[4] = player_id; }
                    }
                    for (let player_id of rope_ids) {
                        const player = game.gamedatas.players[player_id];
                        const name_span = game.bga.gameui.format_block('jstpl_colored_name', {
                            player_id : player_id,
                            color : `#${player.color}`,
                            player_name : player.name,
                        });
						if (!rope_order) { rope_order += 'Rope order:'; }
                        rope_order += `<br>${name_span}`;
                    }
                }
				return rope_order;
			},

	        climbingTooltip: function(ele, card_type, log=false) {
	        	const card = game.gamedatas.climbing_cards[card_type];
	        	const bg_pos = card['x_y'];
				const description = dojo.string.substitute("${description}", { description: card['description'] });
				const effect_a_flavor = dojo.string.substitute("${effect_a_flavor}", { effect_a_flavor: card['effect_a_flavor'] });
				const effect_a = dojo.string.substitute("${effect_a}", { effect_a: card['effect_a'] });
				const effect_b_flavor = dojo.string.substitute("${effect_b_flavor}", { effect_b_flavor: card['effect_b_flavor'] });
				const effect_b = dojo.string.substitute("${effect_b}", { effect_b: card['effect_b'] });
	        	const log_pic = (log) ? `<div class="climbing climbing_tt" style="background-position: -${bg_pos[0]}% -${bg_pos[1]}%; margin-bottom: 5px;"></div>` : '';
	        	const html = `<div class="climbing_tooltip_wrapper"><div style="margin-bottom: 5px;"><strong>${description}</strong></div>
	        				  ${log_pic}
	        				  <div style="text-align: center;"><i>${effect_a_flavor}</i></div><br><div>${effect_a}</div>
	        				  <div style="text-align: center; position: relative; bottom: 4px;">_________________________</div>
	        				  <div style="text-align: center;"><i>${effect_b_flavor}</i></div><br><div>${effect_b}</div></div>`;
	        	game.bga.gameui.addTooltipHtml(ele, html, 1000);
	        },

	        summitBetaTooltip: function(ele, summit_beta_type) {
	        	const token = game.gamedatas.summit_beta_tokens[summit_beta_type];
	        	const bg_pos = token['x_y'];
				const description = dojo.string.substitute("${description}", { description: token['description'] });
				const effect_string = dojo.string.substitute("${effect_string}", { effect_string: token['effect_string'] });
				const subscript_string = token['subscript_string'] ? dojo.string.substitute("${subscript_string}", { subscript_string: token['subscript_string'] }) : '';
	        	const html = `<div style="margin-bottom: 5px;"><strong>${description}</strong></div>
                            <div class="summit_beta summit_beta_tt" style="background-position: -${bg_pos[0]}% -${bg_pos[1]}%;"></div>
                            <div>${effect_string}</div>
                            <div style="font-size:10px;"><i>${subscript_string}</i></div>`;
                game.bga.gameui.addTooltipHtml(ele, html, 1000);
	        },

			sharedObjectiveTooltip: function(shared_objective) {
				const shared_objectives = game.gamedatas.shared_objectives;
				const objective = shared_objectives[shared_objective];
                const bg_pos = objective['x_y'];
				const subscript = (objective['subscript_string'])
									? dojo.string.substitute("${subscript}", { subscript: objective['subscript_string'] })
									: '';
				const description = dojo.string.substitute("${description}", { description: objective['description'] });
				const condition = dojo.string.substitute("${condition}", { condition: objective['objective_string'] });
                const objective_tracker_ele = document.querySelector(`.so_${shared_objective}`).firstElementChild;
                const html = `<div style="margin-bottom: 5px;"><strong>${description}</strong></div>
                            <div class="shared_objective shared_objective_tt" style="background-position: -${bg_pos[0]}% -${bg_pos[1]}%;"></div>
                            <div>${condition}</div>
                            <div style="font-size:10px;">${subscript}</div>
                            <br>
                            ${objective_tracker_ele.innerHTML}`;
                game.bga.gameui.addTooltipHtml(`shared_objective${shared_objective}`, html, 1000);
			},

			personalObjectiveTooltip: function(ele, personal_objective_type, log=false) {
				const objective = game.gamedatas.personal_objectives[personal_objective_type];
				const bg_pos = objective['x_y'];
				const description = dojo.string.substitute("${description}", { description: objective['description'] });
				const text = dojo.string.substitute("${text}", { text: objective['text'] });
				const mark = dojo.string.substitute("${mark}", { mark: objective['mark'] });
				let pitch_names = [...objective['pitch_names']];
				let tracker = null;

				if (game.gamedatas.personal_objectives_tracker && Object.keys(game.gamedatas.personal_objectives_tracker).includes(String(personal_objective_type))) {
					tracker = game.gamedatas.personal_objectives_tracker[personal_objective_type];
				}
				else if (game.gamedatas.opponents_objectives_tracker) {
					let found_key = null;
					const temp_tracker = game.gamedatas.opponents_objectives_tracker;
					for (const parent_key in temp_tracker) {
						if  (temp_tracker.hasOwnProperty(parent_key)
						  && temp_tracker[parent_key].hasOwnProperty(personal_objective_type)) {
							found_key = parent_key;
							break;
						}
					}
					tracker = game.gamedatas.opponents_objectives_tracker[found_key][personal_objective_type];
				}
				else { tracker = []; } // spectator
				const tracker_num = tracker.length < 3 ? tracker.length : 3;
				const tracker_tt = `${tracker_num}/3 completed`;

				const log_tt_tops = objective['log_tt_tops'];
				const padding = objective['log_tt_padding_rights'];
				let pitches_wrapper = `<div id="po_tt_pitches" style="top: ${log_tt_tops['pitches']};">`;
				pitch_names.forEach(pitch => {
					const pitch_description = dojo.string.substitute("${pitch_description}", { pitch_description: pitch });
					pitches_wrapper += pitch_description + '<br>';
				});
				pitches_wrapper += '</div>';
				const call_it_like_you_see_it = personal_objective_type === '3' ? `<div id="po_tt_cilysi">${_('Any route with')}</div><br>` : '';
				const html = (log) ?
									`<div class="personal_objective personal_objective_tt" style="background-position: -${bg_pos[0]}% -${bg_pos[1]}%;"></div>
									 <div class="po_tt_wrapper log_below">
									 <div id="po_tt_title" style="top: ${log_tt_tops['title']};${padding['title']}"><strong>${description}</strong></div><br>
									 <hr id="title_hr" class="tt_hr" style="top: ${log_tt_tops['title_hr']};">
									 <div id="po_tt_text" style="top: ${log_tt_tops['text']};${padding['text']}">${text}</div><br>
									 <hr id="text_hr" class="tt_hr" style="top: ${log_tt_tops['text_hr']};">
									 <div id="po_tt_mark" style="top: ${log_tt_tops['mark']};${padding['mark']}">${mark}</div><br>
									 <hr id="mark_hr" class="tt_hr" style="top: ${log_tt_tops['mark_hr']};">
									 ${call_it_like_you_see_it}
									 ${pitches_wrapper}
									 <br>
									 <strong>${tracker_tt}</strong>
									 </div>`
								   :
								    `<div id="po_tt_title"><strong>${description}</strong></div>
									 <hr id="title_hr" class="tt_hr">
									 <div id="po_tt_text">${text}</div>
									 <hr id="text_hr" class="tt_hr">
									 <div id="po_tt_mark">${mark}</div>
									 <hr id="mark_hr" class="tt_hr">
									 ${call_it_like_you_see_it}
									 ${pitches_wrapper}
									 <br>
									 <strong>${tracker_tt}</strong>`
								   ;
				game.bga.gameui.addTooltipHtml(ele, html, 1000);

				if (log) {
					const label_before = game.bga.gameui.tooltips[ele].label.slice(0, 25);
					const label_after = game.bga.gameui.tooltips[ele].label.slice(25);
					game.bga.gameui.tooltips[ele].label = label_before + ' log_personal_objective_tooltip_parent' + label_after;
				}
				else {
					const label_before = game.bga.gameui.tooltips[ele].label.slice(0, 25);
					const label_after = game.bga.gameui.tooltips[ele].label.slice(25);
					game.bga.gameui.tooltips[ele].label = label_before + ' game_personal_objective_tooltip_parent' + label_after;
				}
			},

	        addTooltipsToLog: function() {
	            const item_elements = dojo.query('.item_tooltip:not(.tt_processed)');
	            Array.from(item_elements).forEach(ele => {
	                const ele_id = ele.id;

	                // F13 (replay fix): a log item can name a pitch that isn't on the board yet (a replay's page holds the
	                // whole game's log from the start, Headwall pitches included). Leave the item unprocessed, so a later
	                // sweep adds its tooltip once the pitch exists, and warn once per item.
	                if (ele.classList.contains('pitch_tt')) {
	                    const pitch_type = ele_id.slice(-2).replace(/^\D+/g, '');
	                    if (!document.querySelector(`.p${pitch_type}`)) {
	                        if (!ele.classList.contains('tt_deferred')) {
	                            ele.classList.add('tt_deferred');
	                            const container = ele.parentElement?.closest('[id]')?.id;
	                            this.warnMissingElement('addTooltipsToLog', `.p${pitch_type} for ${ele_id} (in ${container})`, 'tooltip deferred');
	                        }
	                        return;
	                    }
	                }
					ele.classList.add('tt_processed');

	                if (ele.classList.contains('asset_tt')) {
	                    const asset_type = ele_id.slice(-3).replace(/^\D+/g, '');
	                    this.assetTooltip(ele_id, asset_type);
	                }
	                else if (ele.classList.contains('pitch_tt')) {
	                    const pitch_type = ele_id.slice(-2).replace(/^\D+/g, '');
						const hex_num = document.querySelector(`.p${pitch_type}`).id.slice(-2).replace(/^\D+/g, '');
						const skill_tokens = this.getSkillTokens(hex_num);
						const rope_order = this.getRopeOrder(hex_num);
	                    this.pitchTooltip(ele_id, pitch_type, skill_tokens, rope_order);
	                }

	                else if (ele.classList.contains('climbing_tt')) {
	                	const climbing_type = ele_id.slice(-3).replace(/^\D+/g, '');
	                	this.climbingTooltip(ele_id, climbing_type, true);
	                }

	                else if (ele.classList.contains('summit_beta_tt')) {
	                	const summit_beta_type = ele_id.slice(-3).replace(/^\D+/g, '');
	                	this.summitBetaTooltip(ele_id, summit_beta_type);
	                }

					else if (ele.classList.contains('personal_objective_tt')) {
						const personal_objective_type = ele_id.slice(-3).replace(/^\D+/g, '');
						this.personalObjectiveTooltip(ele_id, personal_objective_type, true);
					}
	            });
	        },

	        shouldAnimate: function() {
	            return document.visibilityState !== 'hidden' && !game.bga.gameui.instantaneousMode;
	        },

	        // F13 (replay fix): a console warning (players see nothing) when a handler finds an element missing that
	        // only a click on this client creates. A replay, or a second window of the same player, never clicks.
	        warnMissingElement: function(where, what, outcome) {
	            console.warn(`[FA missing element] ${where} | no ${what} | ${outcome}`);
	        },

	        // F13: the first element matching selector, or null after a warning; the caller then skips that step
	        queryOrWarn: function(selector, where) {
	            const ele = document.querySelector(selector);
	            if (!ele) { this.warnMissingElement(where, selector, 'step skipped'); }
	            return ele;
	        },

	        logInject: function (log_entry) { // also includes names from titlebar
	            const asset_regex = /\[\w+-*\w* *\w*\(\d+\)\]/g;
	            const pitch_regex = /\{\w*[-'. ]*\w*[-'. ]*\w*[-'. ]*\w*[-'. ]*\(*\w* *\w* *\w*\)*\(*\d*\)*\}/g;
	            const climbing_regex = /\/\w* ?\w*'? ?-?\w*'? ?\w* ?\w*-? ?\w* ?\w*!?\(\d*\)\\/g;
	            const summit_beta_regex = /\+\w+ ?\w+\(\d+\)\+/g;
	            const colored_name_regex = /@[\w\d ]+@/g;
				const personal_objectives_regex = /==([^\n()]+)\((\d+)\)==/g;
	            const assets_to_replace = log_entry.matchAll(asset_regex);
	            const pitch_to_replace = log_entry.match(pitch_regex);
	            const climbing_to_replace = log_entry.matchAll(climbing_regex);
	            const summit_beta_to_replace = log_entry.matchAll(summit_beta_regex);
	            const names_to_replace = log_entry.matchAll(colored_name_regex);
				const personal_objectives_to_replace = log_entry.matchAll(personal_objectives_regex);

	            for (let asset of assets_to_replace) {
	                const match = asset[0];
	                const left_parenthesis = match.indexOf('(');
	                const asset_name = match.slice(1, left_parenthesis);
	                const asset_type = match.slice(left_parenthesis+1, match.length-2);

	                const asset_span = this.getTooltipForLog(asset_type, 'asset');
	                log_entry = log_entry.replace(match, asset_span);
	            }

	            if (pitch_to_replace) {

	            	let pitch_name = null;
	            	let pitch_type = null;
	            	if (pitch_to_replace[0] === '{The S.A.T. (Slab Aptitude Test)(38)}') {
	            		pitch_name = 'The S.A.T. (Slab Aptitude Test)';
	            		pitch_type = '38';
	            	}
	            	else {
	            		const left_parenthesis = pitch_to_replace[0].indexOf('(');
		                pitch_name = pitch_to_replace[0].slice(1, left_parenthesis);
		                pitch_type = pitch_to_replace[0].slice(left_parenthesis+1, pitch_to_replace[0].length-2);
	            	}

	                const pitch_span = this.getTooltipForLog(pitch_type, 'pitch');
	                log_entry = log_entry.replace(pitch_to_replace, pitch_span);
	            }

	            for (let climbing of climbing_to_replace) {
					const match = climbing[0];
	            	const left_parenthesis = match.indexOf('(');
	            	const climbing_name = match.slice(1, left_parenthesis);
	            	const climbing_type = match.slice(left_parenthesis+1, match.length-2);

	            	const climbing_span = this.getTooltipForLog(climbing_type, 'climbing');
	            	log_entry = log_entry.replace(match, climbing_span);
	            }

	            for (let summit_beta of summit_beta_to_replace) {
	            	const left_parenthesis = summit_beta[0].indexOf('(');
	            	const summit_beta_name = summit_beta[0].slice(1, left_parenthesis);
	            	const summit_beta_type = summit_beta[0].slice(left_parenthesis+1, summit_beta[0].length-2);

	            	const summit_beta_span = this.getTooltipForLog(summit_beta_type, 'summit_beta');
	            	log_entry = log_entry.replace(summit_beta[0], summit_beta_span);
	            }

	            for (let match of names_to_replace) {
	                const name = match[0].slice(1, -1);

	                const player = Object.values(game.gamedatas.players).find(entry => entry.name === name);

	                const name_span = game.bga.gameui.format_block('jstpl_colored_name', {
				                    		player_id : player.id,
				                    		color : `#${player.color}`,
				                    		player_name : name,
				                      });

	                log_entry = log_entry.replace(match, name_span);
	            }

				for (let personal_objective of personal_objectives_to_replace) {
					const left_parenthesis = personal_objective[0].indexOf('(');
					const personal_objective_name = personal_objective[0].slice(1, left_parenthesis);
					const personal_objective_type = personal_objective[0].slice(left_parenthesis+1, personal_objective[0].length-3);
					const personal_objective_span = this.getTooltipForLog(personal_objective_type, 'personal_objective');
					log_entry = log_entry.replace(personal_objective[0], personal_objective_span);
				}

	            return log_entry;
	        },

	        sanitizeHand: function() {
	        	let temp_hand = Object.keys(game.gamedatas.hand_assets);

	        	dojo.query('#assets_wrap .asset').forEach(ele => {
	        		const asset_id = ele.id.slice(-3).replace(/^\D+/g, '');
	        		if (temp_hand.includes(asset_id)) {
	        			const idx = temp_hand.indexOf(asset_id);
	        			temp_hand.splice(idx, 1);
	        		} else {
	        			ele.parentElement.remove();
	        			ele.remove();
	        		}
	        	});
	        },

	        sanitizeAssetBoards: function() {
	        	const board_assets = game.gamedatas.board_assets;
	        	for (const player_id of Object.keys(board_assets)) {

					if (this.notAZombie(player_id)) {
						const player = game.gamedatas.players[player_id];
						const character_id = player.character;
						const character = game.gamedatas.characters[character_id];

						const asset_board = game.gamedatas.board_assets[player_id];
						for (const type of Object.keys(asset_board)) {

							if (character_id === '2' && type === 'gear') { continue; } // Free Soloist
							let slots = 4;
							if (character_id === '6') { slots = type === 'gear' ? 5 : 3; } // Young Prodigy

							let temp_type = [];
							for (let i=1; i<=slots; i++) {
								const card_obj = game.gamedatas.board_assets[player_id][type][String(i)];
								if (Object.values(card_obj).length > 0) {
									temp_type.push(Object.keys(card_obj)[0]);
								}
							}

							dojo.query(`#asset_board_${player_id} > #${character.name}_${type} .played_asset`).forEach(ele => {
								const asset_id = ele.id.slice(-3).replace(/^\D+/g, '');
								if (temp_type.includes(asset_id)) {
									const idx = temp_type.indexOf(asset_id);
									temp_type.splice(idx, 1);
								} else {
									ele.remove();
								}
							});

							const db_tucked_num = Object.keys(asset_board[type]['tucked']).length;
							const ele_tucked_num = dojo.query(`#${character.name}_${type} .asset_counter_num`)[0];
							ele_tucked_num.innerHTML = db_tucked_num;
						}
					}
	        	}
	        },

	        getCurrentPlayerResources: function() {
	        	let resources = {};

	        	resources.water = game.gamedatas.resource_tracker['water'];
	        	resources.psych = game.gamedatas.resource_tracker['psych'];

	        	resources.skills = game.gamedatas.resource_tracker['skills'];
	        	resources.permanent_skills = game.gamedatas.resource_tracker['permanent_skills'];

	        	resources.any_asset = resources.skills.gear + resources.skills.face + resources.skills.crack + resources.skills.slab
	        						  + resources.permanent_skills.gear + resources.permanent_skills.face
	        						  + resources.permanent_skills.crack + resources.permanent_skills.slab;
	        	resources.any_skill = resources.any_asset - (resources.skills.gear + resources.permanent_skills.gear);

				resources.any_asset_in_hand = resources.skills.gear + resources.skills.face + resources.skills.crack + resources.skills.slab;
				resources.any_skill_in_hand = resources.any_asset_in_hand - resources.skills.gear;

	        	resources.techniques = game.gamedatas.resource_tracker['techniques'];

	        	resources.asset_board = game.gamedatas.resource_tracker['asset_board']['skills'];

	        	return JSON.parse(JSON.stringify(resources)); // deep copy so as not to affect game.gamedatas.resource_tracker
	        },

	        updatePlayerResources: function (player_id, updated_resources) {

	        	const player_names_and_colors = game.gamedatas.player_names_and_colors;
	        	const character_num = player_names_and_colors[player_id].hasOwnProperty('character') ? player_names_and_colors[player_id]['character'] : 0;
	        	const character_name = character_num ? game.gamedatas.characters[character_num]['name'] : null;

	        	let max_water_psych;
	        	if (character_name === 'phil') { max_water_psych = 7; }
	        	else if (character_name) { max_water_psych = 6; }
	        	else { max_water_psych = 0; }

	            if (updated_resources['water'] > max_water_psych) { updated_resources['water'] = max_water_psych; }
	            if (updated_resources['psych'] > max_water_psych) { updated_resources['psych'] = max_water_psych; }

	            dojo.query(`#player_board_${player_id} .resource`).forEach((ele) => {

	                const resource = ele.id.substring(0, ele.id.indexOf('_num'));
	                if (updated_resources.hasOwnProperty('skills') 
	                	&& updated_resources['skills'].hasOwnProperty(resource) 
	                	&& ['gear', 'face', 'crack', 'slab'].includes(resource)) {

		                	const updated_resource = updated_resources['skills'][resource];
			                ele.innerHTML = updated_resource + updated_resources['permanent_skills'][resource];
			                game.gamedatas.resource_tracker['skills'][resource] = updated_resource;
		            }

		            else if (updated_resources.hasOwnProperty('techniques') 
		            	&& updated_resources['techniques'].hasOwnProperty(resource) 
		            	&& ['precision', 'balance', 'pain_tolerance', 'power', 'wild'].includes(resource)) {
			            	const updated_resource = updated_resources['techniques'][resource];
			                ele.innerHTML = updated_resource;
			                game.gamedatas.resource_tracker['techniques'][resource] = updated_resource;
		            }

		            if (updated_resources.hasOwnProperty('water') && resource === 'water') { ele.innerHTML = updated_resources['water']; }
	            	if (updated_resources.hasOwnProperty('psych') && resource === 'psych') { ele.innerHTML = updated_resources['psych']; }
	            });
	        },

	        getAssetType: function(/*string*/ asset_type_arg) {
                const skills = game.gamedatas.asset_cards[asset_type_arg]['skills'];
                let type = '';
                for (const [key, value] of Object.entries(skills)) {
                    if (value) { type = key; }
                }
                return type;
	        },

	        getAssetTechnique: function(/*string*/ asset_type_arg) {
	        	const techniques = game.gamedatas.asset_cards[asset_type_arg]['techniques'];
	        	let technique = '';
	        	if (Object.values(techniques).includes('wild')) { technique = 'wild'; }
	        	else {
	        		for (const [key, value] of Object.entries(techniques)) {
		        		if (value) { technique = key; }
		        	}
	        	}
	        	return technique;
	    	},

			getCurrentClimbingCard: function() {
				const climbing_card_ele = dojo.query('.drawn_climbing')[0];
                const climbing_card_id = climbing_card_ele ? climbing_card_ele.id.slice(-3).replace(/^\D+/g, '') : null;
                const climbing_card_type_arg = climbing_card_id ? game.gamedatas.climbing_card_identifier[climbing_card_id] : null;

				return climbing_card_type_arg;
			},

	        getCurrentPitch: function(player_id) {
	        	const meeple_parent = dojo.query(`#meeple_${player_id}`)[0].parentElement;
	        	if (meeple_parent.parentElement.id != `player_board_${player_id}`) { return meeple_parent.id.slice(-2).replace(/^\D+/g, ''); }
	        	else { return '0'; }
	        },

			tradeEnabled: function() {
				const hand = game.gamedatas.hand_assets;
				const hand_types = {
					'gear' : 0,
					'face' : 0,
					'crack' : 0,
					'slab' : 0,
				};
				Object.values(hand).forEach(type_arg => {
					const type = this.getAssetType(type_arg);
					hand_types[type]++;
				});
				const available_types = Object.keys(hand_types).filter(type => hand_types[type] >= 3);
				return available_types.length > 0 ? available_types : false;
			},

	        includesDeep: function(array, value) {
	        	return array.some(subArray => {
	        		return subArray.every(
	        			(subArrayElem, index) => subArrayElem === value[index]
	        		);
	        	});
	        },

			removeBacktrackPitchSets: function(pitch_sets) {
				const seen_pairs = new Set();
				const result = [];

				for (const pair of pitch_sets) {
					const canonical_pair = [...pair].sort((a, b) => a - b).join('-');

					if (!seen_pairs.has(canonical_pair)) {
						seen_pairs.add(canonical_pair);
						result.push(pair);
					}
				}

				return result;
			},

	        getRope: function(/*strings*/ previous_pitch, current_pitch, board) {
	        	const path = [Number(previous_pitch), Number(current_pitch)];
	        	let rotation;
	        	let mini = false;

	        	if (previous_pitch === '0') { rotation = '210'; mini = true; }

	        	else {
					const LL_mini = board === 'desert' ?
					[
						[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], [0, 7], [0, 8], [16, 22], [17, 22], [18, 22], [19, 22], 
						[20, 22], [21, 22], [24, 22], [25, 22], [26, 22], [16, 23], [17, 23], [18, 23], [19, 23], [20, 23], 
						[21, 23], [25, 23], [26, 23], [16, 24], [17, 24], [18, 24], [19, 24], [20, 24], [21, 24], [22, 24], 
						[26, 24], [16, 25], [17, 25], [18, 25], [19, 25], [20, 25], [21, 25], [22, 25], [23, 25], [16, 26], 
						[17, 26], [18, 26], [19, 26], [20, 26], [21, 26], [22, 26], [23, 26], [24, 26]
					] :
					[			// board === 'forest
						[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], [0, 7], [0, 8], [0, 9], [0, 10], [20, 28], [20, 29],
						[20, 30], [20, 31], [20, 32], [20, 33], [20, 34], [21, 28], [21, 29], [21, 30], [21, 31], [21, 32], 
						[21, 33], [21, 34], [22, 28], [22, 29], [22, 30], [22, 31], [22, 32], [22, 33], [22, 34], [23, 28],
						[23, 29], [23, 30], [23, 31], [23, 32], [23, 33], [23, 34], [24, 28], [24, 29], [24, 30], [24, 31],
						[24, 32], [24, 33], [24, 34], [25, 28], [25, 29], [25, 30], [25, 31], [25, 32], [25, 33], [25, 34],
						[26, 28], [26, 29], [26, 30], [26, 31], [26, 32], [26, 33], [26, 34], [27, 28], [27, 29], [27, 30],
						[27, 31], [27, 32], [27, 33], [27, 34]
					];
					const UR_mini = board === 'desert' ?
					[
						[18, 16], [19, 16], [20, 16], [21, 16], [22, 16], [23, 16], [24, 16], [25, 16], [26, 16], [19, 17], [20, 17], 
						[21, 17], [22, 17], [23, 17], [24, 17], [25, 17], [26, 17], [16, 18], [20, 18], [21, 18], [22, 18], [23, 18], 
						[24, 18], [25, 18], [26, 18], [16, 19], [17, 19], [21, 19], [22, 19], [23, 19], [24, 19], [25, 19], [26, 19], 
						[16, 20], [17, 20], [18, 20], [22, 20], [23, 20], [24, 20], [25, 20], [26, 20], [16, 21], [17, 21], [18, 21], 
						[19, 21], [22, 21], [23, 21], [24, 21], [25, 21], [26, 21]
					] :
					[			// board === 'forest
						[22, 20], [23, 20], [24, 20], [25, 20], [26, 20], [27, 20], [28, 20], [29, 20], [30, 20], [31, 20], [32, 20],
						[33, 20], [34, 20], [23, 21], [24, 21], [25, 21], [26, 21], [27, 21], [28, 21], [29, 21], [30, 21], [31, 21],
						[32, 21], [33, 21], [34, 21], [20, 22], [24, 22], [25, 22], [26, 22], [27, 22], [28, 22], [29, 22], [30, 22],
						[31, 22], [32, 22], [33, 22], [34, 22], [20, 23], [21, 23], [25, 23], [26, 23], [27, 23], [28, 23], [29, 23],
						[30, 23], [31, 23], [32, 23], [33, 23], [34, 23], [20, 24], [21, 24], [22, 24], [26, 24], [27, 24], [28, 24],
						[29, 24], [30, 24], [31, 24], [32, 24], [33, 24], [34, 24], [20, 25], [21, 25], [22, 25], [23, 25], [27, 25],
						[28, 25], [29, 25], [30, 25], [31, 25], [32, 25], [33, 25], [34, 25], [20, 26], [21, 26], [22, 26], [23, 26],
						[24, 26], [28, 26], [29, 26], [30, 26], [31, 26], [32, 26], [33, 26], [34, 26], [20, 27], [21, 27], [22, 27],
						[23, 27], [24, 27], [25, 27], [28, 27], [29, 27], [30, 27], [31, 27], [32, 27], [33, 27], [34, 27]
					];
					const LL = board === 'desert' ?
					[
						[9, 1], [10, 2], [11, 3], [12, 4], [13, 5], [14, 6], [15, 7], [16, 9], [17, 10], [18, 11], [19, 12], [20, 13], 
						[21, 14], [27, 22], [28, 23], [29, 24], [30, 25], [31, 27], [32, 29]
					] : 
					[		// board === 'forest
						[11, 1], [12, 2], [13, 3], [14, 4], [15, 5], [16, 6], [17, 7], [18, 8], [19, 9], [20, 11], [21, 12], [22, 13],
						[23, 14], [24, 15], [25, 16], [26, 17], [27, 18], [35, 28], [36, 29], [37, 30], [38, 31], [39, 32], [40, 33],
						[41, 35], [42, 37], [43, 39]
					];
					const L = board === 'desert' ?
					[
						[2, 1], [3, 2], [4, 3], [5, 4], [6, 5], [7, 6], [8, 7], [10, 9], [11, 10], [12, 11], [13, 12], [14, 13],
						[15, 14], [17, 16], [18, 17], [19, 18], [20, 19], [21, 20], [23, 22], [24, 23], [25, 24], [26, 25],
						[28, 27], [29, 28], [30, 29]
					] :
					[	   // board === 'forest
						[2, 1], [3, 2], [4, 3], [5, 4], [6, 5], [7, 6], [8, 7], [9, 8], [10, 9], [12, 11], [13, 12], [14, 13], [15, 14],
						[16, 15], [17, 16], [18, 17], [19, 18], [21, 20], [22, 21], [23, 22], [24, 23], [25, 24], [26, 25], [27, 26],
						[29, 28], [30, 29], [31, 30], [32, 31], [33, 32], [34, 33], [36, 35], [37, 36], [38, 37], [39, 38], [40, 30]
					];
					const UL = board === 'desert' ?
					[
						[2, 9], [3, 10], [4, 11], [5, 12], [6, 13], [7, 14], [8, 15], [10, 16], [11, 17], [12, 18], [13, 19], [14, 20],
						[15, 21], [23, 27], [24, 28], [25, 29], [26, 30], [28, 31], [30, 32]
					] :
					[		// board === 'forest
						[2, 11], [3, 12], [4, 13], [5, 14], [6, 15], [7, 16], [8, 17], [9, 18], [10, 19], [12, 20], [13, 21], [14, 22],
						[15, 23], [16, 24], [17, 25], [18, 26], [19, 27], [29, 35], [30, 36], [31, 37], [32, 38], [33, 39], [34, 40],
						[36, 41], [38, 42], [40, 43]
					];
					const UR = board === 'desert' ?
					[
						[1, 9], [2, 10], [3, 11], [4, 12], [5, 13], [6, 14], [7, 15], [9, 16], [10, 17], [11, 18], [12, 19], [13, 20],
						[14, 21], [22, 27], [23, 28], [24, 29], [25, 30], [27, 31], [29, 32]
					] :
					[		// board === 'forest
						[1, 11], [2, 12], [3, 13], [4, 14], [5, 15], [6, 16], [7, 17], [8, 18], [9, 19], [11, 20], [12, 21], [13, 22],
						[14, 23], [15, 24], [16, 25], [17, 26], [18, 27], [28, 35], [29, 36], [30, 37], [31, 38], [32, 39], [33, 40],
						[35, 41], [37, 42], [39, 43]
					];
					const R  = board === 'desert' ?
					[
						[1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [9, 10], [10, 11], [11, 12], [12, 13], [13, 14], 
						[14, 15], [16, 17], [17, 18], [18, 19], [19, 20], [20, 21], [22, 23], [23, 24], [24, 25], [25, 26],
						[27, 28], [28, 29], [29, 30]
					] :
					[		// board === 'forest
						[1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [11, 12], [12, 13], [13, 14], [14, 15],
						[15, 16], [16, 17], [17, 18], [18, 19], [20, 21], [21, 22], [22, 23], [23, 24], [24, 25], [25, 26], [26, 27],
						[28, 29], [29, 30], [30, 31], [31, 32], [32, 33], [33, 34], [35, 36], [36, 37], [37, 38], [38, 39], [39, 40]
					];
					const LR = board === 'desert' ?
					[
						[9, 2], [10, 3], [11, 4], [12, 5], [13, 6], [14, 7], [15, 8], [16, 10], [17, 11], [18, 12], [19, 13], [20, 14],
						[21, 15], [27, 23], [28, 24], [29, 25], [30, 26], [31, 28], [32, 30]
					] :
					[		// board === 'forest
						[11, 2], [12, 3], [13, 4], [14, 5], [15, 6], [16, 7], [17, 8], [18, 9], [19, 10], [20, 12], [21, 13], [22, 14],
						[23, 15], [24, 16], [25, 17], [26, 18], [27, 19], [35, 29], [36, 30], [37, 31], [38, 32], [39, 33], [40, 34],
						[41, 36], [42, 38], [43, 40]
					];

					switch (true) {
						case this.includesDeep(LL, path):
							rotation = '30';
							break;
						case this.includesDeep(LL_mini, path):
							rotation = '30';
							mini = true;
							break;
						case this.includesDeep(L, path):
							rotation = '90';
							break;
						case this.includesDeep(UL, path):
							rotation = '150';
							break;
						case this.includesDeep(UR, path):
							rotation = '210';
							break;
						case this.includesDeep(UR_mini, path):
							rotation = '210';
							mini = true;
							break;
						case this.includesDeep(R, path):
							rotation = '270';
							break;
						case this.includesDeep(LR, path):
							rotation = '330';
							break;
					}
	        	}
	        	return({rotation: rotation, mini: mini});
	    	},

	        updateTitlebar: function(message) {

				$('page-title').querySelectorAll('.name_span').forEach(ele => { ele.remove(); });
				$('gameaction_status').querySelectorAll('.name_span').forEach(ele => { ele.remove(); });
				const you_regex = /You/g;
				const you_to_replace = message.match(you_regex);
				let you_span;
				if (you_to_replace) {
					const player_id = game.bga.players.getCurrentPlayerId();
					const names_and_colors = game.gamedatas.player_names_and_colors;
					const player_color = names_and_colors[player_id]['color'];
					you_span = document.createElement('span');
					you_span.innerHTML = _('You');
					you_span.style.color = player_color;
					message = message.replace(you_to_replace, '');
					$('gameaction_status').innerHTML = '';
					$('gameaction_status').append(you_span);
					$('gameaction_status').innerHTML += message;
					$('pagemaintitletext').innerHTML = '';
					$('pagemaintitletext').append(you_span);
					$('pagemaintitletext').innerHTML += message;
				}
				else {
					$('gameaction_status').innerHTML = message;
					$('pagemaintitletext').innerHTML = message;
				}
				this.resizeTitlebar();
	        },

			updateTitlebarAddon: function(message, type) {

				switch (type) {
					case 'round':
						const round_tracker = $('round_tracker');
						round_tracker.innerHTML = _('Round: ') + message;
						break;

					case 'phase':
						const phase_tracker = $('phase_tracker');
						phase_tracker.innerHTML = dojo.string.substitute(_("Phase: ${message}"), { message : message });
						break;
				}
			},

			setupOutsideClickListener: function(target_elements, closeCallback, reference=false) {

				this.removeOutsideClickListener();
				const game_instance = game;
				const targets = Array.isArray(target_elements) ? target_elements : [target_elements];
				if (!reference) {
					const general_actions = $('generalactions');
					targets.push(general_actions);
				}
				game_instance.globalCloseCallback = closeCallback;
				game_instance.globalOutsideClickListener = (evt) => {
					const clicked_inside = targets.some(target => target && target.contains(evt.target));
					// F13 (replay fix): in a replay, a click outside the game's area (the replay's "Next move" and the rest of the
					// framework's page) leaves the popup open. Closing it there hid the Portaledge before the next move drew from it
					const replay = (typeof g_archive_mode !== 'undefined' && g_archive_mode) || typeof g_replayFrom !== 'undefined';
					if (!clicked_inside && replay && !$('FirstAscent_table_display')?.contains(evt.target)) { return; }
					if (!clicked_inside) {
						this.triggerOutsideClickClose();
					}
				};

				// defer binding to prevent immediate firing
				setTimeout(() => {
					window.addEventListener('click', game_instance.globalOutsideClickListener, { capture: true });
				}, 0);
			},

			triggerOutsideClickClose: function() {

				const game_instance = game;
				if (game_instance && typeof game_instance.globalCloseCallback === 'function') {
					game_instance.globalCloseCallback();
					this.removeOutsideClickListener();
				}
			},

			removeOutsideClickListener: function() {

				const game_instance = game;
				if (game_instance && game_instance.globalOutsideClickListener) {
					window.removeEventListener('click', game_instance.globalOutsideClickListener, { capture: true });
					game_instance.globalOutsideClickListener = null;
					game_instance.globalCloseCallback = null;
				}
			},

			toggleScorecard: function() {

				const toggle_button = $('scorecard_toggle');
				const scorecard = $('scorecard');
				const opponent_objectives_toggle = $('opponent_objectives_toggle');
				
				if (toggle_button.classList.contains('addon_on')) { // turn off
					scorecard.style.display = 'none';
					toggle_button.classList.remove('addon_on');
					toggle_button.classList.add('addon_off');
					toggle_button.innerHTML = _('Show<br>Scorecard');
					this.deleteExtraneousStats();
					if (game.gamedatas.gamestate.name === 'gameEnd') {
						$('climbing_dimmer').classList.remove('dim_bg');
					}
				}
				else if (toggle_button.classList.contains('addon_off')) { // turn on
					scorecard.style.display = '';
					toggle_button.classList.remove('addon_off');
					toggle_button.classList.add('addon_on');
					toggle_button.innerHTML = _('Hide<br>Scorecard');

					if (opponent_objectives_toggle && opponent_objectives_toggle.classList.contains('addon_on')) {
						opponent_objectives_toggle.click();
					}
					// if (shared_objectives_toggle && shared_objectives_toggle.classList.contains('addon_on')) {
					// 	shared_objectives_toggle.click();
					// }
					if (game.gamedatas.gamestate.name === 'gameEnd') {
						$('climbing_dimmer').classList.add('dim_bg');
					}

					const closePopup = () => {
						this.toggleScorecard();

						this.removeOutsideClickListener();
					};
					this.setupOutsideClickListener([$('scorecard'), $('scorecard_toggle')], closePopup);
				}
			},

			toggleOpponentObjectives: function(evt) {

				const toggle_button = $('opponent_objectives_toggle');
				const opponent_objectives = $('opponent_objectives_box');
				const scorecard_toggle = $('scorecard_toggle');
				const personal_objectives_toggle = $('personal_objectives_toggle');

				if (toggle_button.classList.contains('addon_on')) { // turn off
					opponent_objectives.style.display = 'none';
					toggle_button.classList.remove('addon_on');
					toggle_button.classList.add('addon_off');
					toggle_button.innerHTML = _('Show Opponent<br>Objectives');
					this.deleteExtraneousStats();
				}
				else if (toggle_button.classList.contains('addon_off')) { // turn on
					opponent_objectives.style.display = '';
					toggle_button.classList.remove('addon_off');
					toggle_button.classList.add('addon_on');
					toggle_button.innerHTML = _('Hide Opponent<br>Objectives');

					if (scorecard_toggle && scorecard_toggle.classList.contains('addon_on')) {
						scorecard_toggle.click();
					}
					// if (shared_objectives_toggle && shared_objectives_toggle.classList.contains('addon_on')) {
					// 	shared_objectives_toggle.click();
					// }
					if (personal_objectives_toggle && personal_objectives_toggle.classList.contains('addon_on')) {
						personal_objectives_toggle.click();
					}

					const closePopup = () => {
						this.toggleOpponentObjectives();

						this.removeOutsideClickListener();
					};
					this.setupOutsideClickListener([$('scorecard'), $('opponent_objectives_toggle')], closePopup);
				}
			},

			deleteExtraneousStats: function() {

				if ($('player_stats')) {
					$('player_stats').querySelectorAll('tr').forEach(row => {
						const columns = row.querySelectorAll('td');
						let uninitiated = true;
						for (let i=0; i<columns.length; i++) {
							if (columns[i].textContent.trim() !== '-') {
								uninitiated = false;
								break;
							}
						}
						if (uninitiated) { row.remove(); }
					});
				}
			},

			chooseTrifectaOption: function(evt) {
				const trifecta_box = $('trifecta_box');
				const trifecta_selected_box = $('trifecta_selected_box');

				if (evt === 'show_trifecta') {
					trifecta_box.style.display = 'block';
					$('trifecta_show_button').remove();

					// set popup to close if user clicks x or outside of element
					const closePopup = () => {
						trifecta_box.style.display = 'none';
						game.bga.statusBar.addActionButton(_('Show options'), () => this.chooseTrifectaOption('show_trifecta'), {
							id: 'trifecta_show_button',
							tooltip: _('Show Trifecta options'),
						});
						
						this.removeOutsideClickListener();
					};

					// attach close logic to X button
					const close_button = $('trifecta_hide_button');
					if (close_button) { close_button.onclick = () => closePopup(); }

					// start listener
					this.setupOutsideClickListener(trifecta_box, closePopup);
				}
				else {
					const button = evt.currentTarget;
					const type = button.id.slice(0, -7);

					if (type === 'trifecta_confirm') {
						if (trifecta_box.querySelectorAll('.trifecta_selected').length === 2) {
							const exposure_button = trifecta_box.querySelector('.tri_exposure.trifecta_selected');
							const exposure = exposure_button.id.slice(0, -7);
							const type_button = trifecta_box.querySelector('.tri_type.trifecta_selected');
							const type = type_button.id.slice(0, -7);
							const player_id = game.bga.gameui.getActivePlayerId();
							this.trifecta_selections[player_id] = `${exposure} ${type}`;
							document.querySelectorAll('.trifecta_selected').forEach(ele => { ele.classList.remove('trifecta_selected'); });
							trifecta_box.style.display = '';
							$('confirm_button').classList.remove('disabled');
							trifecta_selected_box.style.display = 'block';
							const selected_exposure = exposure_button.cloneNode(true);
							selected_exposure.id = 'selected_exposure';
							selected_exposure.classList.add(exposure);
							selected_exposure.classList.remove('always_cursor', 'trifecta_selected');
							const selected_type = type_button.cloneNode(true);
							selected_type.id = 'selected_type';
							selected_type.classList.add(type);
							selected_type.classList.remove('always_cursor', 'trifecta_selected');
							trifecta_selected_box.append(selected_exposure, selected_type);
							this.removeOutsideClickListener();
						}
					}
					else if (type === 'trifecta_undo') {
						Array.from(trifecta_selected_box.children).forEach(ele => {
							if (ele.id !== 'trifecta_title_clone' && ele.id !== 'trifecta_undo_button') {
								ele.remove();
							}
						});
						trifecta_selected_box.style.display = '';
						trifecta_box.style.display = 'block';
						$('trifecta_confirm_button').style.backgroundColor = '';
						
						// set popup to close if user clicks x or outside of element
						const closePopup = () => {
							trifecta_box.style.display = 'none';
							game.bga.statusBar.addActionButton(_('Show options'), () => this.chooseTrifectaOption('show_trifecta'), {
								id: 'trifecta_show_button',
								tooltip: _('Show Trifecta options'),
							});
							
							this.removeOutsideClickListener();
						};

						// attach close logic to X button
						const close_button = $('trifecta_hide_button');
						if (close_button) { close_button.onclick = () => closePopup(); }

						// start listener
						this.setupOutsideClickListener(trifecta_box, closePopup);
					}
					else {
						const exposures = ['sunny', 'shaded'];
						const types = ['arete', 'corner', 'slab', 'flake', 'roof', 'crack'];
						let selected_property = null;
						if (exposures.includes(type)) { selected_property = 'exposure'; }
						else if (types.includes(type)) { selected_property = 'type'; }
						switch (selected_property) {
							case 'exposure':
								trifecta_box.querySelectorAll('.tri_exposure').forEach(ele => {
									ele.classList.remove('trifecta_selected');
								});
								break;
							case 'type':
								trifecta_box.querySelectorAll('.tri_type').forEach(ele => {
									ele.classList.remove('trifecta_selected');
								});
						}
						button.classList.add('trifecta_selected');

						// enable confirm if both exposure and type are selected
						if (trifecta_box.querySelectorAll('.trifecta_selected').length === 2) {
							$('trifecta_confirm_button').style.backgroundColor = '#4871b6';
						}
					}
				}
			},

			undoTrifecta: function() {
				this.updateTitlebar(_('You must choose a Pitch, Rest, or Trade Assets'));
				if ($('risk_it_message')) { $('risk_it_message').remove(); }
				document.querySelectorAll('.trifecta_selected').forEach(ele => { ele.classList.remove('trifecta_selected'); });
				$('trifecta_box').style.display = '';
				const trifecta_selected_box = $('trifecta_selected_box');
				Array.from(trifecta_selected_box.children).forEach(ele => {
					if (ele.id !== 'trifecta_title_clone' && ele.id !== 'trifecta_undo_button') {
						ele.remove();
					}
				});
				trifecta_selected_box.style.display = '';
				$('trifecta_undo_button').style.display = '';
			},

			toggleTrifectaTypesDrawer: function() {
				const drawer = $('trifecta_types_drawer');
				const triangle = document.querySelector('#trifecta_drawer_toggle path:last-child');
				const action = drawer.style.display === 'grid' ? 'close' : 'open';
				if (action === 'open') {
					drawer.style.display = 'grid';
					triangle.setAttribute('d', 'M 65 85 L 85 85 L 75 60 Z');
				}
				else if (action === 'close') {
					drawer.style.display = '';
					triangle.setAttribute('d', 'M 65 60 L 85 60 L 75 85 Z');
				}
			},
	        
	        displayRequirements: function(resources, requirements, others=false, in_hand=false) {

	        	dojo.query('.requirement_wrap').forEach((ele) => { ele.remove(); });
	        	dojo.query('.requirement_wrap_cards').forEach((ele) => { ele.remove(); });

	        	let temp_resources = structuredClone(resources);

				const gamestate = game.gamedatas.gamestate.name;
				const self = this;

	        	if (!others && requirements != []) {
	        		Object.keys(requirements).forEach(function(type) {

		                const num = requirements[type];
		                for (let i=1; i<=num; i++) {

		                    const requirement_wrap = document.createElement('div');
		                    const wrap_type = ['give_assets', 'any_asset'].includes(type) ? 'requirement_wrap_cards' : 'requirement_wrap';
		                    requirement_wrap.classList.add(wrap_type, `${type}_wrap`);
		                    const requirement_border = document.createElement('div');
		                    const requirement = document.createElement('div');

		                    if (['gear', 'face', 'crack', 'slab', 'any_skill'].includes(type)) { requirement.classList.add('skills_and_techniques'); }
		                    else if (['water', 'psych'].includes(type)) { requirement.classList.add('water_psych'); }
		                    else if (['give_assets', 'any_asset'].includes(type)) { requirement.classList.add('give_assets'); }

		                    const non_skills = ['water', 'psych', 'any_skill', 'any_asset'];
		                    let type_availability = (non_skills.includes(type)) ? temp_resources[type] : temp_resources['skills'][type];
							if (gamestate === 'climbOrRest' && !non_skills.includes(type)) {
								type_availability += temp_resources['permanent_skills'][type];
							}
							if ((type === 'any_skill' || type === 'any_asset') && !in_hand && gamestate === 'climbOrRest') {
								type_availability += Object.values(temp_resources['permanent_skills']).reduce((acc, num) => {
									return acc += num;
								}, 0);
								if (type === 'any_skill') { type_availability -= temp_resources['permanent_skills']['gear']; }
							}

							if (type === 'any_asset' && in_hand) { type_availability = Number($(`hand_num_${game.bga.players.getCurrentPlayerId()}`).innerHTML); }
		                    if (type === 'give_assets') { type_availability = temp_resources['any_asset']; }
							if (type === 'gear' && in_hand === 'gear' && gamestate === 'climbOrRest') {
								type_availability -= temp_resources['permanent_skills']['gear'];
							}

		                    if (1 <= type_availability) {
								
		                    	if (non_skills.includes(type)) { temp_resources[type]--; }
		                    	else {
		                    		if (gamestate === 'climbOrRest' && temp_resources['permanent_skills'][type] > 0) {
		                    			temp_resources['permanent_skills'][type]--;
		                    		}
		                    		else { temp_resources['skills'][type]--; }
		                    		if (type != 'gear') { temp_resources['any_skill']--; }
		                    		temp_resources['any_asset']--;
		                    	}

		                    } else {

		                        if (type === 'gear') { requirement_border.classList.add('gear_border'); }
		                        else if (['face', 'crack', 'slab', 'any_skill'].includes(type)) { requirement_border.classList.add('skill_border'); }
		                        else if (['water', 'psych'].includes(type)) { requirement_border.classList.add('water_psych_border'); }
		                        else if (type === 'give_assets' || type === 'any_asset') { requirement_border.classList.add('give_assets_border'); }
		                    }

		                    switch (type) {
		                        case 'psych': requirement.style.backgroundPosition = '-300% -0%'; break;
		                        case 'water': // fallthrough
		                        case 'any_skill': requirement.style.backgroundPosition = '-400% -0%'; break;
		                        case 'crack': requirement.style.backgroundPosition = '-500% -0%'; break;
		                        case 'face': requirement.style.backgroundPosition = '-600% -0%'; break;
		                        case 'slab': requirement.style.backgroundPosition = '-700% -0%'; break;
		                        case 'gear': requirement.style.backgroundPosition = '-800% -0%'; break;
		                    }
		                    if (requirement_border.classList.length === 1) {
		                        requirement_border.classList.add('requirement_border');
		                        requirement_wrap.append(requirement_border);
		                    }
		                    requirement_wrap.append(requirement);
		                    
		                    const last_ele = $('generalactions').lastElementChild;
		                    last_ele.insertAdjacentElement('afterend', requirement_wrap);
		                }
		            });
	        	}
	        },

			addRequirementBorder: function(evt) {

				const icon = evt.currentTarget;
				const type = icon.classList[1].slice(0, -5);
				const requirement_border = document.createElement('div');
				switch (type) {
					case 'gear': requirement_border.classList.add('gear_border', 'requirement_border', 'ignored'); break;
					case 'face': case 'crack': case 'slab': case 'any_skill': requirement_border.classList.add('skill_border', 'requirement_border', 'ignored'); break;
					case 'water': case 'psych': requirement_border.classList.add('water_psych_border', 'requirement_border', 'ignored'); break;
				}
				icon.prepend(requirement_border);

				document.querySelectorAll('.requirement_wrap').forEach(ele => {
					ele.classList.remove('selectable', 'cursor');
					ele.style.borderRadius = '';
				});
				document.querySelectorAll('.gear_token_border').forEach(ele => {
					ele.remove();
				});
				game.utils.clicksOn('hard_on');
				game.onConfirmPitch(evt);
			},

			checkForRequirementBorder: function(icon) {

				const type = icon.classList[1].slice(0, -5);
				const requirement_border = document.createElement('div');
				switch (type) {

					case 'gear':
						if (game.resources['gear'] < game.pitch_requirements['gear']) {
							requirement_border.classList.add('gear_border', 'requirement_border');
							icon.prepend(requirement_border);
						}
						break;
					case 'psych':
						if (game.resources['psych'] < game.pitch_requirements['psych']) {
							requirement_border.classList.add('water_psych_border', 'requirement_border');
							icon.prepend(requirement_border);
						}
						break;
					case 'any_skill':
						if (game.resources['any_skill'] < (
															  game.pitch_requirements['face'] +
															  game.pitch_requirements['crack'] +
															  game.pitch_requirements['slab'] +
															  game.pitch_requirements['any_skill']
						)) {
							requirement_border.classList.add('skill_border', 'requirement_border');
							icon.prepend(requirement_border);
						}
						break;
				}
			},

			toggleSharedObjectives: function() {

				const toggle = $('shared_objectives_toggle');
				const shared_objectives = $('shared_objectives');
				if (toggle.classList.contains('objectives_hidden')) { // show trackers
					toggle.innerHTML = 'Hide trackers';
					toggle.classList.replace('objectives_hidden', 'objectives_shown');
					shared_objectives.querySelectorAll('.shared_objective_tracker').forEach(ele => {
						ele.style.display = 'block';
					});
				}
				else if (toggle.classList.contains('objectives_shown')) { // hide trackers
					toggle.innerHTML = 'Show trackers';
					toggle.classList.replace('objectives_shown', 'objectives_hidden');
					shared_objectives.querySelectorAll('.shared_objective_tracker').forEach(ele => {
						ele.style.display = '';
					})	;
				}
			},

			updateSharedObjectivesDisplay: function(shared_objectives_tracker) {

				const player_names_and_colors = game.gamedatas.player_names_and_colors;
				// const toggle = $('shared_objectives_toggle');
				for (const [type_arg, info] of Object.entries(shared_objectives_tracker)) {
					const objective_tracker_ele = document.querySelector(`.so_${type_arg} > .shared_objective_tracker`);
					objective_tracker_ele.innerHTML = ''; // removes existing children

					if (['1', '2', '5', '6', '7', '8', '9', '10', '11', '13', '14', '15', '16'].includes(type_arg)) {

						if (Object.values(info['players_met']).length > 0) { info['players_met'] = Object.values(info['players_met']); }
						const players_met = info['players_met'].map(Number);

						for (const player_id in game.gamedatas.players) {
							const player = game.gamedatas.players[player_id];
							const name_span = game.bga.gameui.format_block('jstpl_colored_name', {
								player_id : player_id,
								color : `#${player.color}`,
								player_name : player.name,
							});
							const player_div = dojo.place(
								`<div id="shared_name_${player_id}_${type_arg}" class="shared_player_div">${name_span}:</div>`,
								objective_tracker_ele
							);
							let status_span = '';
							if (players_met.includes(Number(player_id))) {
								status_span += `<span id="shared_check_${player_id}_${type_arg}" class="o_met">\u2713</span>`;
							} else {
								status_span += `<span id="shared_x_${player_id}_${type_arg}" class="o_unmet">X</span>`;
							}
							player_div.insertAdjacentHTML('beforeend', status_span);
						}
					} else if (['3', '4', '12'].includes(type_arg)) {  
						for (const player_id in game.gamedatas.players) {
							const player = game.gamedatas.players[player_id];
							const name_span = game.bga.gameui.format_block('jstpl_colored_name', {
								player_id : player_id,
								color : `#${player.color}`,
								player_name : player.name,
							});
							const player_div = dojo.place(
								`<div id="shared_name_${player_id}_${type_arg}" class="shared_player_div">${name_span}:</div>`,
								objective_tracker_ele
							);
							let num = '0';
							if (info['player_counts'][player_id] > 0) { num = `${info['player_counts'][player_id]}`; }
							const num_span = dojo.place(
								`<span id="shared_num_${player_id}_${type_arg}" class="o_num">${num}</span>`,
								player_div
							);
						}
					}
					// center tracker to objective horizontally
					const objective_ele = objective_tracker_ele.parentElement;
					// objective_tracker_ele.style.display = 'flex';
					// // handle visibility
					// if (toggle.classList.contains('addon_off')) {
					// 	objective_tracker_ele.style.display = '';
					// } else {
					// 	objective_tracker_ele.style.display = 'flex';
					// }

					if (!objective_tracker_ele._scaleObserver) {
						objective_tracker_ele._scaleObserver = new ResizeObserver(entries => {
							for (let entry of entries) {
								// calculate font size based on parent width
								const newFontSize = entry.contentRect.width / 4.5;
								objective_tracker_ele.style.fontSize = `${newFontSize}px`;
							}
						});
						
						// Start observing the parent element
						objective_tracker_ele._scaleObserver.observe(objective_ele);
					}

					this.sharedObjectiveTooltip(type_arg);
				}
			},

	        notif_confirmRequirements: async function (notif) {
	        	return new Promise(async (resolve) => {

		            game.selected_pitch = dojo.query(`.p${notif.args.selected_pitch}`)[0];
		            const player_id = notif.args.player_id;
		            const player = game.gamedatas.players[player_id];
		            const character_id = player.character;
		            const destination_pitch_id = game.selected_pitch.id.slice(-2).replace(/^\D+/g, '');
					const destination_pitch_type_arg = notif.args.selected_pitch;
		            game.gamedatas.pitch_tracker[player_id].push(destination_pitch_id);
		            const pitch_tracker = game.gamedatas.pitch_tracker[player_id];
					const bailed_pitch = game.gamedatas.bailed_pitch[player_id];
		            const rope_overlaps = game.gamedatas.rope_overlaps[player_id];
		            const current_pitch_id = bailed_pitch || pitch_tracker[pitch_tracker.length-2];
					const pitch_rope_order = notif.args.pitch_rope_order;
					const current_climber_order = pitch_rope_order.indexOf(player_id) + 1;
					const final_round = pitch_tracker.length === 9 ? true : false;

					// final round message
					if (final_round && !$('bga-last-turn-banner')) {
						game.bga.gameArea.addLastTurnBanner(
							_('This is the final round!')
						);
					}

					// update shared objectives tracker
					this.updateSharedObjectivesDisplay(notif.args.shared_objectives_tracker);

					// update personal_objectives_tracker
					if (game.bga.players.isCurrentPlayerActive()) {
						this.updatePersonalObjectivesTracker(destination_pitch_type_arg);
					}

		            const animateRopeAndMeepleAndCubes = async () => {
		                return new Promise(async (resolve) =>{

		                    const rope_num = pitch_tracker.length-1;
		                    const current_pitch_ele = current_pitch_id > 0 ? $(`pitch_${current_pitch_id}`) : null;
		                    const destination_pitch_ele = $(`pitch_${destination_pitch_id}`);
		                    const rope_destination = $(`pitch_${destination_pitch_id}_rope`);
		                    const rope_color = game.gamedatas.characters[character_id]['rx_y']['board'];
		                    const meeple = $(`meeple_${player_id}`);
		                    const meeple_origin = meeple.parentElement;
		                    const character_name = game.gamedatas.characters[character_id]['name'];

		                    const rope_info = this.getRope(current_pitch_id, destination_pitch_id, game.gamedatas.board);
		                    const extra_class = rope_info['mini'] ? 'mini_rope' : '';

		                    const rope_block = game.bga.gameui.format_block('jstpl_rope', {
		                        player_id : player_id,
		                        rope_num : rope_num,
		                        extra_classes : extra_class,
		                        rX : rope_color[0],
		                        rY : rope_color[1],
		                    });

		                    // update water and psych cubes
		                    const water = notif.args.selected_summit_betas.includes('5') ? null : -notif.args.water_psych_requirements['water'];
		                    const psych = -notif.args.water_psych_requirements['psych'];

		                    // check for ledge teleportation
		                    let ledge = false;
		                    let ledge_loc = null;
		                    const cutoff_arr = game.board === 'desert' ? ['21', '22'] : ['27', '28'];
		                    const divider = game.board === 'desert' ? 21 : 27;

		                    if (this.ledgeTeleportCheck(current_pitch_id, destination_pitch_id, cutoff_arr)) {

		                    		ledge = true;
		                    		ledge_loc = Number(destination_pitch_id) <= divider ? 'lower' : 'upper';
		                	}
		                	const overflow_ledge = ledge ? `${ledge_loc}_ledge_overflow` : ''
		                	const direction = Number(destination_pitch_id) <= divider ? 'lower_ledge_refresh' : 'upper_ledge_refresh';

		                	// Adjust if overlapping another rope
	                    	let overlap = 0;

	                    	if (ledge) {

	                    		for (let player of Object.keys(game.gamedatas.players)) {
	                    			if (player != player_id) {

	                    				const opponent_pitch_tracker = game.gamedatas.pitch_tracker[player];
	                    				for (let i=0; i<opponent_pitch_tracker.length-1; i++) {

	                    					const opponent_destination = opponent_pitch_tracker[i];
	                    					const opponent_current = opponent_pitch_tracker[i-1] ? opponent_pitch_tracker[i-1]: 0;
	                    					if (opponent_destination === destination_pitch_id
	                    						&& this.ledgeTeleportCheck(opponent_current, opponent_destination, cutoff_arr)) {

	                    						overlap++;
	                    					}
	                    				}
	                    			}
	                    		}
	                    	}
	                    	else {

	                    		for (let player of Object.keys(game.gamedatas.players)) {
		                    		if (player != player_id) {

		                    			const opponent_pitch_tracker = game.gamedatas.pitch_tracker[player];
		                    			for (let i=0; i<opponent_pitch_tracker.length-1; i++) {

		                    				if ((opponent_pitch_tracker[i] === current_pitch_id
		                    					|| opponent_pitch_tracker[i] === destination_pitch_id)
		                    					&&
		                    					  (opponent_pitch_tracker[i+1] === current_pitch_id
		                    					|| opponent_pitch_tracker[i+1] === destination_pitch_id))
		                    					{
		                    						overlap++;
		                    					}
		                    			}
		                    		}
		                    	}
	                    	}
	                    	if (overlap) { game.gamedatas.rope_overlaps[player_id][destination_pitch_id] = overlap; }

	                    	// adjust meeple if overlapping at summit
	                    	const meeple_overlap = dojo.query(`#${destination_pitch_ele.id} .meeple`).length;

		                    if (this.shouldAnimate()) {

			                    await this.updateWaterPsych(player_id, water, psych);

		                    	const rotation = rope_info['rotation'];
		                    	const rope_origin = (rope_num > 1 && bailed_pitch !== '0') ? $(`pitch_${current_pitch_id}_rope`) : $(`${player_id}_rope_counter`);
		                    	let rope_anim = (rope_num > 1 && bailed_pitch !== '0') ? 'rope_pitch_to_pitch' : 'rope_counter_to_pitch';
		                    	const meeple_anim = (rope_num > 1 && bailed_pitch !== '0') ? 'meeple_pitch_to_pitch' : 'meeple_panel_to_pitch';
								const mobile_version = $('ebd-body').classList.contains('mobile_version') ? true : false;
								if (meeple_anim === 'meeple_panel_to_pitch' && mobile_version) {
									$('board').style.zIndex = '1053';
									$('starting_player').style.zIndex = '1054';
								}

		                    	this.updateTitlebar(_('Placing Rope and Climber'));

		                    	// Rope
	                            const overflow_wrapper = dojo.place(
		                    		`<div id="overflow_wrapper_${destination_pitch_id}_${player_id}" class="overflow_${rotation} rope_overflow ${overflow_ledge}">
		                    			<div id="rope_wrapper_${player_id}_${rope_num}" class="rope_wrapper r${rotation}"></div>
		                    		</div>`, rope_destination);
		                    	if (rope_num === 1 || bailed_pitch === '0') {
		                    		overflow_wrapper.classList.remove(`overflow_${rotation}`);
		                    		overflow_wrapper.classList.add('overflow_counter');
									const rope_counter_top = rope_origin.getBoundingClientRect().top;
									const overflow_wrapper_bottom = overflow_wrapper.getBoundingClientRect().bottom;
									const overflow_height = overflow_wrapper_bottom - rope_counter_top;
									overflow_wrapper.style.height = `${overflow_height-8}px`;
		                    	}

		                    	const rope_wrapper = $(`rope_wrapper_${player_id}_${rope_num}`);
		                    	const rope_ele = dojo.place(rope_block, `rope_wrapper_${player_id}_${rope_num}`);
		                    	if (rope_overlaps.hasOwnProperty(current_pitch_id)) { overflow_wrapper.classList.add(`overflow_overlap_${overlap}_${rotation}`); }

		                    	if (!ledge) {

		                    		if (overlap) { rope_wrapper.classList.add(`over_${overlap}_${rotation}`, `over_${overlap}`); }

			                    	const overflow_rect = overflow_wrapper.getBoundingClientRect();
			                    	const overflow_top = overflow_rect.top;
			                    	const overflow_left = overflow_rect.left;

			                    	rope_origin.append(rope_wrapper);
			                    	const rope_origin_rect = rope_wrapper.getBoundingClientRect();
			                    	const rope_origin_top = rope_origin_rect.top;
			                    	const rope_origin_left = rope_origin_rect.left;

			                    	rope_destination.append(rope_wrapper);
			                    	const rope_destination_rect = rope_wrapper.getBoundingClientRect();
			                    	let rope_destination_top = rope_destination_rect.top;
									if (game.gamedatas.board === 'forest') {
										rope_destination_top += 2;
									}
			                    	const rope_destination_left = rope_destination_rect.left;
			                    	overflow_wrapper.append(rope_wrapper);

			                    	const rope_origin_top_diff = (rope_origin_top - overflow_top);
									const rope_origin_left_diff = (rope_origin_left - overflow_left);
									const rope_destination_top_diff = (rope_destination_top - overflow_top);
									const rope_destination_left_diff = (rope_destination_left - overflow_left);

			                    	if (rope_num == 1 || bailed_pitch === '0') {
										// derive dynamic offsets relative to the origin element's size
										const originRect = rope_origin.getBoundingClientRect();
										const dynamicOffsetY = originRect.height * 1.7;
										const dynamicOffsetX = originRect.width * -.9;

										rope_wrapper.style.top = `${rope_origin_top_diff}px`;
										rope_wrapper.style.left = `${rope_origin_left_diff}px`;
										
										// explicitly declare the start position for the 0% keyframe
										rope_wrapper.style.setProperty('--dtop-start', `${rope_origin_top_diff}px`);
										rope_wrapper.style.setProperty('--dleft-start', `${rope_origin_left_diff}px`);
										
										// set proportional waypoint coordinates
										rope_wrapper.style.setProperty('--dtcounter', `${rope_origin_top_diff + dynamicOffsetY}px`);
										rope_wrapper.style.setProperty('--dlcounter', `${rope_origin_left_diff + dynamicOffsetX}px`);
									}

			                    	const differential = this.getRopeDifferentials(destination_pitch_id, rotation, overlap, rope_wrapper.getBoundingClientRect().width);

			                    	// ensure the differential logic returns unscaled pixels; otherwise, scale it as well
									rope_wrapper.style.setProperty('--dt', `${rope_destination_top_diff + differential[0]}px`);
									rope_wrapper.style.setProperty('--dl', `${rope_destination_left_diff + differential[1]}px`);
		                    	}
								rope_wrapper.classList.add(`climber_${current_climber_order}`);

		                    	// Meeple
		                    	const temp_meeple = dojo.place(`<div id="meeple_${player_id}" class="meeple"></div>`, destination_pitch_ele);
		                        const new_width = temp_meeple.getBoundingClientRect().width;
		                        const new_height = temp_meeple.getBoundingClientRect().height;
		                        temp_meeple.remove();
		                        meeple.style.setProperty('--dw', `${new_width}px`);
		                        meeple.style.setProperty('--dh', `${new_height}px`);

		                    	const meeple_origin_doc = meeple.getBoundingClientRect();
		                    	const meeple_origin_doc_top = meeple_origin_doc.top;
		                    	const meeple_origin_doc_left = meeple_origin_doc.left;
								const meeple_origin_doc_width = meeple_origin_doc.width;
								const meeple_origin_doc_height = meeple_origin_doc.height;

								if (meeple_anim === 'meeple_panel_to_pitch' && mobile_version) {
									const meeple_placeholder = meeple.cloneNode();
									meeple_placeholder.id = 'meeple_placeholder';
									meeple.after(meeple_placeholder);
									meeple_placeholder.style.visibility = 'hidden';
								}
		                    	destination_pitch_ele.append(meeple);

		                    	if (meeple_overlap) { meeple.classList.add(`over_meeple_${meeple_overlap}`); }
		                    	const meeple_destination_style = window.getComputedStyle(meeple);
		                    	const meeple_destination_top = Number(meeple_destination_style.getPropertyValue('top').slice(0, -2));
		                    	const meeple_destination_left = Number(meeple_destination_style.getPropertyValue('left').slice(0, -2));
		                    	const meeple_destination_doc = meeple.getBoundingClientRect();
		                    	const meeple_destination_doc_top = meeple_destination_doc.top;
		                    	const meeple_destination_doc_left = meeple_destination_doc.left;

		                    	const meeple_top_diff = meeple_origin_doc_top - meeple_destination_doc_top;
		                    	const meeple_left_diff = meeple_origin_doc_left - meeple_destination_doc_left;

		                    	meeple.style.top = `${meeple_destination_top + meeple_top_diff}px`;
		                    	meeple.style.left = `${meeple_destination_left + meeple_left_diff}px`;
								meeple.style.width = `${meeple_origin_doc_width}px`;
								meeple.style.height = `${meeple_origin_doc_height}px`;
		                    	meeple.style.setProperty('--dt', `${meeple_destination_top}px`);
		                    	meeple.style.setProperty('--dl', `${meeple_destination_left}px`);

		                    	if (ledge) {

		                    		const ledge_rope_anim = destination_pitch_id <= divider ? 'lower_ledge_destination' : 'upper_ledge_destination';

		                    		let args = [meeple, destination_pitch_ele];
		                    		// meeple.remove(); // TESTING
		                    		await this.animationPromise(meeple, 'meeple_pitch_to_pitch', 'anim', this.moveToNewParent(), false, true, ...args);
		                    		meeple.style.zIndex = '';
			                        meeple.style.top = '';
			                        meeple.style.left = '';
			                        if (overlap) {
										overflow_wrapper.classList.add(`over_${overlap}_${ledge_loc}`);
										overflow_wrapper.firstElementChild.classList.add(`over_${overlap}`);
									}

			                        // FOR TESTING
			                        // const overflow_clone = overflow_wrapper.cloneNode(true);
			                        // rope_destination.append(overflow_clone);
			                        // overflow_clone.firstElementChild.classList.add('upper_ledge_refresh');

									// temporarily elevate z-index during animation to prevent clipping
									rope_wrapper.style.zIndex = '1050';
		                    		await this.animationPromise(rope_wrapper, ledge_rope_anim, 'anim', null, false, false);
									rope_wrapper.style.zIndex = '';
		                    		resolve();
		                    	}
		                    	else {

		                    		const rope_and_meeple_anim = [];

			                        let args = [rope_wrapper, rope_destination];
			                        rope_and_meeple_anim.push(this.animationPromise.bind(null, rope_wrapper, rope_anim, 'anim', this.moveToNewParent(), false, true, ...args));
			                        // overflow_wrapper.remove(); // TESTING

			                        args = [meeple, destination_pitch_ele];
			                        rope_and_meeple_anim.push(this.animationPromise.bind(null, meeple, meeple_anim, 'anim', this.moveToNewParent(), false, true, ...args));
			                        // meeple.remove(); // TESTING

			                        Promise.all(rope_and_meeple_anim.map(func => { return func(); }))
			                        .then(() => {
										if (meeple_anim === 'meeple_panel_to_pitch' && mobile_version) {
											$('board').style.zIndex = '';
											$('starting_player').style.zIndex = '';
											$('meeple_placeholder').remove();
										}
										rope_wrapper.parentElement.zIndex = '';
			                        	meeple.style.zIndex = '';
			                        	meeple.style.top = '';
			                        	meeple.style.left = '';
										meeple.style.width = '';
										meeple.style.height = '';
			                        	rope_wrapper.style.top = '';
			                        	rope_wrapper.style.left = '';

			                        	overflow_wrapper.remove();

			                        	if (rope_num == 1) {
			                        		meeple.addEventListener('mouseover', this.highlightRoute);
			                        		meeple.addEventListener('mouseout', this.unHighlightRoute);
			                        	}
			                            resolve();
			                        });

			                        // FOR TESTING
			                        // const rope_clone = rope_wrapper.cloneNode(true);
			                        // rope_destination.append(rope_clone);
			                        // rope_clone.classList.remove('rope_pitch_to_pitch');
			                        // rope_clone.style.top = '';
			                        // rope_clone.style.left = '';
			                        // const overflow_clone = overflow_wrapper.cloneNode(true);
			                        // rope_destination.append(overflow_clone);

			                        // const meeple_clone = meeple.cloneNode(true);
			                        // meeple_clone.classList.remove('meeple_panel_to_pitch');
			                        // destination_pitch_ele.append(meeple_clone);
		                    	}

		                    } else { // shouldn't animate

		                    	this.updateWaterPsych(player_id, water, psych);
		                    	const rotation = rope_info['rotation'];
		                    	let rope_wrapper = null;
		                    	if (ledge) {

		                    		const overflow_wrapper = dojo.place(
			                    		`<div id="overflow_wrapper_${destination_pitch_id}_${player_id}" class="overflow_${rotation} rope_overflow ${overflow_ledge}">
			                    			<div id="rope_wrapper_${player_id}_${rope_num}" class="rope_wrapper r${rotation} ${direction}"></div>
			                    		</div>`, rope_destination);
			                    	if (rope_num === 1) {
			                    		overflow_wrapper.classList.remove(`overflow_${rotation}`);
			                    		overflow_wrapper.classList.add('overflow_counter');
			                    	}
			                    	rope_wrapper = $(`rope_wrapper_${player_id}_${rope_num}`);

			                    	if (overlap) {
										overflow_wrapper.classList.add(`over_${overlap}_${ledge_loc}`);
										overflow_wrapper.firstElementChild.classList.add(`over_${overlap}`);
									}
		                    	}
		                    	else {

		                    		rope_wrapper = dojo.place(`<div id="rope_wrapper_${player_id}_${rope_num}" class="rope_wrapper r${rotation}"></div>`, $(`pitch_${destination_pitch_id}_rope`));

		                    		if (overlap) { rope_wrapper.classList.add(`over_${overlap}_${rotation}`, `over_${overlap}`); }
		                    	}
								rope_wrapper.classList.add(`climber_${current_climber_order}`);
		                    	
		                        const rope_ele = dojo.place(rope_block, rope_wrapper);
		                        destination_pitch_ele.append(meeple);
		                        if (rope_num == 1) {
			                        		meeple.addEventListener('mouseover', this.highlightRoute);
			                        		meeple.addEventListener('mouseout', this.unHighlightRoute);
			                        	}
		                        resolve();
		                    }
		                })
		            };
		            await animateRopeAndMeepleAndCubes();

					const current_pitch = dojo.attr(`pitch_${destination_pitch_id}`, 'class').slice(-2).replace(/^\D+/g, '');
					const skill_tokens = this.getSkillTokens(current_pitch);
					const rope_order = this.getRopeOrder(destination_pitch_id);
					this.pitchTooltip(`pitch_${destination_pitch_id}_click`, destination_pitch_type_arg, skill_tokens, rope_order);
		            const rope_num = game.gamedatas.pitch_tracker[player_id].length-1;
		            $(`rope_num_${player_id}`).innerHTML = `${8 - rope_num}`;
					game.gamedatas.bailed_pitch = notif.args.bailed_pitch;

					// points tracker
					game.bga.playerPanels.getScoreCounter(player_id).incValue(notif.args.new_points);

		            this.addTooltipsToLog();
		            resolve();
	        	});
	        },

			updatePersonalObjectivesTracker: function(destination_pitch_type_arg) {

				const personal_objectives_tracker = game.gamedatas.personal_objectives_tracker;
				for (let objective_id of Object.keys(personal_objectives_tracker)) {
					const objective = game.gamedatas.personal_objectives[objective_id];
					const pitch_ids = objective.pitch_ids;
					if (pitch_ids.includes(destination_pitch_type_arg)) {
						let idx = pitch_ids.indexOf(destination_pitch_type_arg);
						if (objective_id === '3') {
							switch(idx) {
								case 0: case 1: case 2:     idx = 0; break;
								case 3: case 4: case 5:     idx = 1; break;
								case 6: case 7:             idx = 2; break;
								case 8: case 9: case 10:    idx = 4; break;
								case 11: case 12: case 13:  idx = 5; break;
							}
						}
						if (!personal_objectives_tracker[objective_id].includes(idx)) {
							personal_objectives_tracker[objective_id].push(idx);
						}
						const obj_ele = $(`personal_objective_${objective_id}`);
						const po_tracker = obj_ele.firstElementChild;
						const po_num = personal_objectives_tracker[objective_id].length < 3 ? personal_objectives_tracker[objective_id].length : 3;
						po_tracker.innerHTML = `${po_num}/3`;
						if (po_num === 3) { po_tracker.style.color = 'green'; }
						this.personalObjectiveTooltip($(`personal_objective_${objective_id}`), objective_id);
					}
				}
			},

	        ledgeTeleportCheck: function(current_pitch_id, destination_pitch_id, cutoff_arr) {

				const current_num = Number(current_pitch_id);
				const dest_num = Number(destination_pitch_id);
				const difference = Math.abs(dest_num - current_num);
				const current_arr = JSON.stringify([current_pitch_id, destination_pitch_id].sort());
				const co_arr = JSON.stringify(cutoff_arr);

	        	if (game.ledge.includes(current_pitch_id) &&  game.ledge.includes(destination_pitch_id)) {
					if ( (difference > 1 && current_arr !== co_arr)				// not adjacent
					  || (difference ===1 && current_arr === co_arr) ) {		// on the cutoff
						return true;
					}
				}
            	else { return false; }
	        },

	        getRopeDifferentials: function(destination_pitch_id, rotation, overlap, current_width) { // returns [top, left] differentials

				const reference_width = 30.057; // desktop size
				const scale = current_width / reference_width;

				const scaleDiff = ([t, l]) => [t * scale, l * scale];

	        	if (game.gamedatas.board === 'desert') {

	        		if (   ['1', '2', '3', '4', '5', '6', '7', '8'].includes(destination_pitch_id)
	        			&& rotation === '210') {

	        				return scaleDiff([2, 0.4]);
	        		}

	        		switch (rotation) {

		        		case ('150'): {
		        			if (destination_pitch_id === '15') { return scaleDiff([0, 0.2]); }
		        			else if (destination_pitch_id === '19') { return scaleDiff([0, 0.25]); }
		        			else if (destination_pitch_id === '21') { return scaleDiff([0, 0.1]); }
		        			else if (destination_pitch_id === '29') { return scaleDiff([-0.5, 0]); }
		        			else { return scaleDiff([0, -0.25]); }
		        		}
		        		case ('210'): {
		        			if (overlap) { return [0, 0]; }
		        			else if (destination_pitch_id === '15') { return scaleDiff([0, -0.2]); }
		        			else if (destination_pitch_id === '29') { return scaleDiff([0, -0.25]); }
		        			else if (destination_pitch_id === '32') { return scaleDiff([0, -0.25]); }
		        			else { return scaleDiff([0, 0.15]); }
		        		}
		        		case ('270'): {
		        			if (destination_pitch_id === '8') { return [0, 0]; }
		        			else { return scaleDiff([0, 0.25]); }
		        		}
		        	}
	        	}
	        	else if (game.gamedatas.board === 'forest') {


	        	}

	        	return [0, 0];
	        },

	        highlightRoute: function(event) {

	        	const meeple = event.target;
	        	const player_id = meeple.id.split('_').pop();
				const player_id_length = player_id.length;
	        	const color = game.gamedatas.player_names_and_colors[player_id]['color'];
	        	dojo.query('.rope').forEach(ele => {

	        		if (ele.id.slice(0, player_id_length) === player_id) {
	        			ele.style.boxShadow = `0 0 5px 2px ${color}`;
	        			ele.style.zIndex = '50';
	        		}
	        		else { ele.style.opacity = 0.25; }
	        	});
	        },

	        unHighlightRoute: function(event) {

	        	const meeple = event.target;
	        	const player_id = meeple.id.split('_').pop();
				const player_id_length = player_id.length;
	        	dojo.query('.rope').forEach(ele => {

	        		if (ele.id.slice(0, player_id_length) === player_id) {
	        			ele.style.boxShadow = '';
	        			ele.style.zIndex = '';
	        		}
	        		else { ele.style.opacity = ''; }
	        	});
	        },

			moveClimbingSlotBehindPageTitle: function() {
				const climbing_slot = $('climbing_slot');
				const crimper_display = $('crimper_display');

				// 1. Capture current position and state
				const rect = climbing_slot.getBoundingClientRect();
				this.climbing_slot_state = {
					parent: climbing_slot.parentNode,
					nextSibling: climbing_slot.nextElementSibling, // To put it back in exact order
					originalStyle: climbing_slot.style.cssText
				};

				// 2. Apply fixed positioning to match exact screen location
				climbing_slot.style.position = 'fixed';
				climbing_slot.style.top = rect.top + 'px';
				climbing_slot.style.left = rect.left + 'px';
				climbing_slot.style.width = rect.width + 'px';
				climbing_slot.style.transform = 'none';

				// 3. Move to body
				$('board').appendChild(climbing_slot);

				// Cool-Headed Crimper
				if (crimper_display) {
					const crimp_rect = crimper_display.getBoundingClientRect();
					this.crimper_display_state = {
						parent: crimper_display.parentNode,
						nextSibling: crimper_display.nextElementSibling,
						originalStyle: crimper_display.style.cssText
					};
					crimper_display.style.position = 'fixed';
					crimper_display.style.top = crimp_rect.top + 'px';
					crimper_display.style.left = crimp_rect.left + 'px';
					crimper_display.style.width = crimp_rect.width + 'px';
					crimper_display.style.transform = 'none';
					$('board').appendChild(crimper_display);
				}
			},

			restoreClimbingSlot: function() {
				const climbing_slot = $('climbing_slot');
				const crimper_display = $('crimper_display');

				// Cool-Headed Crimper
				if (crimper_display) {
					this.crimper_display_state.parent.insertBefore(crimper_display, this.crimper_display_state.nextSibling);
					crimper_display.style.cssText = this.crimper_display_state.originalStyle;
					delete this.crimper_display_state;
					crimper_display.style.transform = '';
				}

				// 1. Restore to original parent and position
				// usage of insertBefore handles if it was in the middle of other elements
				this.climbing_slot_state.parent.insertBefore(climbing_slot, this.climbing_slot_state.nextSibling);

				// 2. Restore original styles (removes fixed positioning, resets z-index)
				climbing_slot.style.cssText = this.climbing_slot_state.originalStyle;
				climbing_slot.style.transform = '';

				// 3. Clear state
				delete this.climbing_slot_state;
			},

			freezeScroll: function() {
				// Save current position
				const scrollY = window.scrollY;
				
				// Fix body in place, shifting it up by the scroll amount
				document.body.style.position = 'fixed';
				document.body.style.top = `-${scrollY}px`;
				document.body.style.width = '100%';
				document.body.style.overflowY = 'scroll'; // Force scrollbar to stay visible
			},

			unfreezeScroll: function() {
				// Retrieve the scroll position from the body's top value
				const scrollY = document.body.style.top;
				
				// Reset styles
				document.body.style.position = '';
				document.body.style.top = '';
				document.body.style.width = '';
				document.body.style.overflowY = '';
				
				// Jump back to the original position immediately
				window.scrollTo(0, parseInt(scrollY || '0') * -1);
			},

	        retractClimbingCard: async function() {
	        	return new Promise(async (resolve) => {

					dojo.query('.choice').forEach(ele => { ele.style.pointerEvents = 'none'; });

	        		const climbing_card_ele = $('climbing_slot').firstElementChild;
					const climbing_card_id = climbing_card_ele.id.slice(-3).replace(/^\D+/g, '');
					const climbing_card_type_arg = game.gamedatas.climbing_card_identifier[climbing_card_id];
	        		const destination = $('climbing_discard_straightened');
		        	const args = [climbing_card_ele, destination, null, false, true];
		        	$('climbing_slot').style.display = 'block';
		        	$('climbing_dimmer').classList.remove('dim_bg');
		        	dojo.query('.selected_choice').forEach((ele) => { ele.classList.remove('selected_choice'); });

		        	if (this.shouldAnimate()) {

						const titlebar_backup = $('pagemaintitletext').cloneNode(true);
						dojo.query('#generalactions > .action-button').forEach(ele => { ele.style.display = 'none'; });
						this.updateTitlebar(_('Discarding Climbing Card'));
		        		await this.animationPromise(climbing_card_ele, 'climbing_card_slot_to_display', 'anim', this.moveToNewParent(), false, true, ...args);
		
						$('pagemaintitletext').innerHTML = titlebar_backup.innerHTML;
						dojo.query('#generalactions > .action-button').forEach(ele => { ele.style.display = ''; });
		        	} else { destination.append(climbing_card_ele); }

					this.climbingTooltip(climbing_card_ele.id, climbing_card_type_arg);
					$('climbing_slot').style.display = '';
		        	resolve();
	        	});
	        },

			discardClimbingCard: async function() {
				return new Promise(async (resolve) => {

					const card_ele = $('climbing_discard_straightened').firstElementChild;
					const destination = $('climbing_discard_90');
					const args = [card_ele, destination, 3];
					await this.animationPromise(card_ele, 'climbing_card_discard', 'anim', this.moveToNewParent(), false, true, ...args);
					card_ele.classList.remove('drawn_climbing');
					this.cleanClimbingDiscardPile();
					resolve();
				});
			},

	        // **** Climbing effects ****

			checkClimbingChoices: function(bomber=false) {

				game.choices_info = {
					a : {
						display_requirements : [],
						requirements_met : true,
						no_target_message : false,
						in_hand : false,
					},

					b : {
						display_requirements : [],
						requirements_met : true,
						no_target_message : false,
						in_hand : false,
					},
				};

				const choices = [dojo.query('.drawn_climbing .a')[0], dojo.query('.drawn_climbing .b')[0]];
				for (const choice of choices) {
					const option = choice.classList[1];
					const card_id = choice.parentElement.id.slice(-3).replace(/^\D+/g, '');
					const card_type = game.gamedatas.climbing_card_identifier[card_id];
					const choice_args = game.gamedatas.climbing_cards[card_type][`${option}_args`];
					const hand_size = dojo.query('#assets_wrap .asset').length;
					const requirements = {'water': choice_args.water, 'psych': choice_args.psych};
					const others = game.gamedatas.climbing_cards[card_type][`${option}_args`].hasOwnProperty('others') || false;
					const any_skill = game.gamedatas.climbing_cards[card_type][`${option}_args`]['discard_type'] === 'any_skill' ? true : false;
					const any_asset = game.gamedatas.climbing_cards[card_type][`${option}_args`]['discard_type'] === 'any_asset' ? true : false;
					const ignore_requirements = choice_args.ignore_requirements ? true : false;

					const gear_in_hand = choice_args.gear_in_hand ? true : false;
					const card_in_hand = choice_args.card_in_hand ? true : false;
					const played = !gear_in_hand && !card_in_hand ? true : false;
					const give_gear_card = choice_args.give_gear_card ? true : false;
					if (!give_gear_card) { requirements['give_assets'] = choice_args.give_assets; }
					const steal_asset = (choice_args.steal_asset || choice_args.benefit == 'stealAsset') ? true : false;
					let requirements_met = true;
					let no_target_message = false;

					if (gear_in_hand) { game.choices_info[option]['in_hand'] = 'gear'; }
					else if (card_in_hand) { game.choices_info[option]['in_hand'] = 'card'; }

					this.resources = this.getCurrentPlayerResources();

					if (played) {
						const board_skills = this.resources['asset_board'];
						for (const skill of ['gear', 'face', 'crack', 'slab']) {
							this.resources['skills'][skill] += board_skills[skill];
						}
						this.resources['any_asset'] += Object.values(board_skills).reduce((a, b) => a + b, 0);
						this.resources['any_skill'] = this.resources['any_asset'] - (this.resources['skills']['gear'] + this.resources['asset_board']['gear']);
					}

					if (!ignore_requirements) {
						let asset_requirements = null;
						if (gear_in_hand || give_gear_card) { asset_requirements = [['gear', -1]]; }
						else if (card_in_hand || any_asset) {
							if (card_type == 12) { asset_requirements = [['any_asset', -2]]; }
							else { asset_requirements = [['any_asset', -1]]; }

							if (card_in_hand && game.gamedatas.hand_count[game.bga.players.getCurrentPlayerId()] === 0) { requirements_met = false; }
						}
						else { asset_requirements = Object.entries(choice_args.assets); }

						if (any_skill) { asset_requirements.push(['any_skill', -choice_args['discard_num']]); }

						for (const [type, value] of asset_requirements) { requirements[type] = value; }
						Object.keys(requirements).forEach(key => requirements[key] = (requirements[key] < 0) ? Math.abs(requirements[key]) : 0);

						game.choices_info[option]['display_requirements'].push(JSON.parse(JSON.stringify(this.resources)), requirements, others, !played);

						if (choice_args.water < 0 && this.resources['water'] < Math.abs(choice_args.water)) { requirements_met = false; }
						if (choice_args.psych < 0 && this.resources['psych'] < Math.abs(choice_args.psych)) { requirements_met = false; }

						if (played) {
							for (const [type, value] of asset_requirements) {
								if (type == 'any_asset' && this.resources['any_asset'] < Math.abs(value)) { requirements_met = false; }
								else if (type == 'any_skill' && this.resources['any_skill'] < Math.abs(value)) { requirements_met = false; }
								else if (value < 0 && this.resources['skills'][type] + this.resources['asset_board'][type] < Math.abs(value)) {
									requirements_met = false;
								}
							}
						} else {
							for (const [type, value] of asset_requirements) {
								if (type == 'any_asset' && this.resources['any_asset_in_hand'] < Math.abs(value)) { requirements_met = false; }
								else if (type == 'any_skill' && this.resources['any_skill_in_hand'] < Math.abs(value)) { requirements_met = false; }
								if (value < 0 && this.resources['skills'][type] < Math.abs(value)) {
									requirements_met = false;
								}
							}
						}
						if (choice_args.give_assets > 0 && hand_size < choice_args.give_assets) { requirements_met = false; }
					
					} else if (ignore_requirements) { game.choices_info[option]['display_requirements'].push(this.resources, []); }

					if (steal_asset) {
						let steal_requirement_met = false;
						no_target_message = true;

						dojo.query('.asset_board_slot > .asset').forEach(ele => {
							const player_id = ele.parentElement.parentElement.parentElement.id.split('_').pop();

							if (player_id != game.bga.players.getCurrentPlayerId() && !['3', '8', '14'].includes(card_type)) {
								steal_requirement_met = true;
								no_target_message = false;
							}
							else if (player_id != game.bga.players.getCurrentPlayerId() && ['3', '8', '14'].includes(card_type)) {
								const asset_id = ele.id.slice(-3).replace(/^\D+/g, '');
								const asset_arg = game.gamedatas.asset_identifier[asset_id];
								const asset_type = this.getAssetType(asset_arg);
								if (asset_type == 'gear') {
									steal_requirement_met = true;
									no_target_message = false;
								}
							}
						});
						if (!requirements_met || !steal_requirement_met) { requirements_met = false; }
					}

					if (game.character_id === '2') {
						let no_legal_target = false;
						switch (card_type) {
							case '3':
								if (option === 'b') { no_legal_target = true; } break;
							case '8':
								if (option === 'a') { no_legal_target = true; } break;
							case '28':
								if (option === 'b') { game.free_solo_hecked = true; } break;
							case '30':
								if (option === 'a') { no_legal_target = true; } break;
							case '40':
								if (option === 'a') { no_legal_target = true; } break;
						}
						if (no_legal_target) {
							requirements_met = false;
							no_target_message = true;
						}
					}

					game.choices_info[option]['requirements_met'] = requirements_met;
					game.choices_info[option]['no_target_message'] = no_target_message;
				}

				// Jesus Piece
				const hand_summit_beta_tokens = this.getHandSummitBetaTokens();
				const jesus_piece = Object.values(hand_summit_beta_tokens).includes('10');

				if (!game.choices_info['a']['requirements_met'] && !game.choices_info['b']['requirements_met'] && !jesus_piece) {
					
					game.bga.gameui.addActionButton('pass_button', _('Pass'), (evt) => game.onPassClimbingCard(evt), null, false, 'white');
					$('generalactions').lastElementChild.insertAdjacentHTML('afterend',
						`<span id="pass_message" class="msg">${_('You cannot choose<br>either option')}</span>`
					);
				}
			},

	        parseClimbingEffect: async function(type, notif) { // type = 'cost' or 'benefit'
	        	return new Promise(async resolve => {
		        	const player_id = notif.args.player_id;
		        	let effect = '';
		        	if (type === 'autoPortaledge') { effect = 'autoPortaledge'; }
		        	else if (type === 'cost' && notif.args.cost) { effect = notif.args.cost; }
		        	else if (type === 'benefit' && notif.args.benefit) { effect = notif.args.benefit; }

		        	switch (effect) {
		        		case 'updateWaterPsych':
		        			const water = notif.args.water_psych_for_climbing['water'];
	            			const psych = notif.args.water_psych_for_climbing['psych'];

	            			if (notif.args.choice_args.hasOwnProperty('others')) {
	            				for (let player of Object.keys(game.gamedatas.players)) { 
	            					if (player != player_id) {
	            						let new_water = Number($(`water_num_${player}`).innerHTML) + water;
	            						let new_psych = Number($(`psych_num_${player}`).innerHTML) + psych;
	            						const max_water_psych = dojo.query(`#player_${player_id} .cube_wrap`).length / 2 - 1;
	            						if (new_water > max_water_psych) { new_water = max_water_psych; }
	            						if (new_psych > max_water_psych) { new_psych = max_water_psych; }

	            						await this.updateWaterPsych(player, water, psych);
	            						this.updatePlayerResources(player, {'water' : new_water, 'psych' : new_psych});
	            					}
	            				}
	            			} else if (notif.args.choice_args.hasOwnProperty('all')) {
	            				for (let player of Object.keys(game.gamedatas.players)) {
	            					let new_water = Number($(`water_num_${player}`).innerHTML) + water;
            						let new_psych = Number($(`psych_num_${player}`).innerHTML) + psych;
            						const max_water_psych = dojo.query(`#player_${player} .cube_wrap`).length / 2 - 1;
	            					if (new_water > max_water_psych) { new_water = max_water_psych; }
	            					if (new_psych > max_water_psych) { new_psych = max_water_psych; }

	            					await this.updateWaterPsych(player, water, psych);
	            					if (player == game.bga.players.getCurrentPlayerId()) { this.updatePlayerResources(player, {'water' : new_water, 'psych' : new_psych}); }
	            				}
	            			}
		        			if (notif.args.choice_args.hasOwnProperty('others') || notif.args.choice_args.hasOwnProperty('all')) { 
		        				await (async function() { return new Promise(resolve => setTimeout(resolve, 600)) })();
					            resolve();
		        			} else {
		        				let new_water = Number($(`water_num_${player_id}`).innerHTML) + water;
	            				let new_psych = Number($(`psych_num_${player_id}`).innerHTML) + psych;
		        				await this.updateWaterPsych(player_id, water, psych);
		        				this.updatePlayerResources(player_id, {'water' : new_water, 'psych' : new_psych});
		        				resolve();
		        			}
		        			break;

		        		case 'autoPortaledge':
		        			const hand_count = notif.args.hand_count;
		        			const last_card = notif.args.last_card;
		        			const refill_portaledge = notif.args.refill_portaledge;
							const player_resources = notif.args.player_resources;

		        			if (player_id == game.bga.players.getCurrentPlayerId()) {
		        				const type_arg = notif.args.portaledge_type_arg;
				                const id = notif.args.portaledge_draw.id;
				                const hand_count = notif.args.hand_count
				                await this.portaledge(player_id, [type_arg], [id], true, hand_count, null, false, 0, 0, last_card, refill_portaledge, player_resources);
			        			resolve();
			        			break;
		        			} else {
		        				const portaledge_type = notif.args.portaledge_type;
		        				const hand_count = notif.args.hand_count;
			        			await this.portaledgeOpponent(player_id, {[portaledge_type]: 1}, true, hand_count, null, false, 0, 0, last_card, refill_portaledge);
			        			resolve();
			        			break;
		        			}
		        		default :
		        			resolve();
		        			break;
		        	}
		        })
	        },

			updateWaterPsych: async function(player_id, water = 0, psych = 0) {
				this.clicksOff();

				const self = this;

				const update = async function(water_or_psych) {
					const msg_translated = dojo.string.substitute(_("Adjusting ${water_or_psych}"), {
						water_or_psych: water_or_psych.charAt(0).toUpperCase() + water_or_psych.slice(1),
					});
					self.updateTitlebar(msg_translated);
					const num = water_or_psych == 'water' ? water : psych;
					const abbreviation = water_or_psych == 'water' ? 'w' : 'p';
					const cube = dojo.query(`#player_${player_id} .cb_${water_or_psych}`)[0];
					const current_loc = Number(cube.parentElement.id.at(-1));
					let new_num = current_loc + Number(num);
					if (new_num < 0) { new_num = 0; }
					const max_num = dojo.query(`#player_${player_id} .cube_wrap`).length / 2 - 1;
					const new_loc = new_num <= max_num ? new_num : max_num;
					const destination = dojo.query(`#player_${player_id} .cb_${abbreviation}_${new_loc}`)[0];
					if (destination && self.shouldAnimate()) {
						const args = [cube, destination];
						await self.animationPromise(cube, 'water_psych_cubes', 'anim', self.moveToNewParent(), false, true, ...args);
					} else if (destination) { destination.append(cube); }
					$(`${water_or_psych}_num_${player_id}`).innerHTML = new_loc;

					game.gamedatas.water_psych_tracker[player_id][water_or_psych] = new_loc;
					if (player_id == game.bga.players.getCurrentPlayerId()) { game.gamedatas.resource_tracker[water_or_psych] = new_loc; }
				};

				if (this.notAZombie(player_id)) {
					if (water < 0) { await update('water'); }
					if (psych < 0) { await update('psych'); }
					if (water > 0) { await update('water'); }
					if (psych > 0) { await update('psych'); }
				}

				this.clicksOn();
			},

	        portaledge: async function(player_id, type_args, ids, auto=false, hand_count, climbing_card_info=null, share=false, water=0, psych=0, last_card, refill_portaledge, player_resources=null) {
	        	return new Promise(async resolve => {

					this.clicksOff();

	        		const rest = game.gamedatas.gamestate.name === 'resting' ? true : false;
	        		const refill = refill_portaledge.length != [] ? true : false;

	        		const asset_cards_arr = ids.map((ele, index) => {
	        			return [ele, type_args[index]];
	        		});
	        		const new_card_slots = this.resizeHand('asset', ids);
	        		let cards= [];
	        		let cards_for_hand = [];
	        		let card_asset_types = [];
	        		let card_technique_types = [];
	        		let asset_portaledge_to_display = [];
	        		const portaledge = $('portaledge');

	        		let i = ids.length;
	        		for (const card_arr of asset_cards_arr) {
	        			const id = card_arr[0];
	        			const type_arg = card_arr[1];
	        			const asset = game.gamedatas.asset_cards[type_arg];
	        			const type = this.getAssetType(type_arg);
	        			card_asset_types.push(type);
	        			game.gamedatas.hand_assets[id] = type_arg;
	        			for (const [type, num] of Object.entries(asset.techniques)) {
	        				if (num > 0) { card_technique_types.push(type); }
	        			}
	        			const slot_num = new_card_slots[id];
	        			const hand_slot = $(`hand_asset_${slot_num}`);
	        			const card = game.bga.gameui.format_block('jstpl_asset_card', {
	        											CARD_ID : id,
	        											EXTRA_CLASSES : '',
	        											acX : asset.x_y[0],
	        											acY : asset.x_y[1],
	        									});
	        			cards_for_hand.push([card, hand_slot]);
	        			const display_slot = $(`deck_draw_${i}`);
	        			i--;
	       
	        			const flip_arr = [game.bga.gameui.format_block('jstpl_flip_card', {
	        				card_id : id,
	        				extra_classes : '',
	        				back_type : 'asset asset_back_for_flip',
	        				front_type : 'asset',
	        				cX : asset.x_y[0],
	        				cY : asset.x_y[1],
	        			}), $(`porta${type}`)];

	        			cards.push([card, display_slot, hand_slot, flip_arr]);
	        		}

	        		if (this.shouldAnimate()) {

	        			await this.updateWaterPsych(player_id, water, psych);

	        			if (ids.length > 0) {

	        				this.updateTitlebar(_('Drawing Asset/s from the Portaledge'));
		        			if (auto) {
		        				portaledge.style.display = 'block';
			                    await this.animationPromise(portaledge, 'portaledge_open', 'anim', null, false, false);
			                    await (async function() { return new Promise(resolve => setTimeout(resolve, 300)) })();
		        			}

		                    let asset_display_to_hand = [];
		                    $('asset_deck_draw').style.display = 'flex';
							portaledge.querySelectorAll('.porta_minus').forEach(ele => { ele.remove(); });
							portaledge.querySelectorAll('.porta_plus').forEach(ele => { ele.remove(); });
							portaledge.querySelectorAll('.draw_num').forEach(ele => { ele.remove(); });

							$('asset_deck_draw').style.zIndex = '299';
		                    await (async () => {
		                    	return new Promise(async (resolve) => {

		                    		this.updateTitlebar(_('Drawing Asset/s from the Portaledge'));
									game.bga.gameui.removeActionButtons();

		                    		let card_idx = 1;
		                    		for (const [card, display_slot, hand_slot, flip_arr] of cards) {

		                    			const deck_ele = flip_arr[1];
		                    			const deck = deck_ele.id;
		                    			const type = deck.slice(5);

		                    			// Animating Card

		                    			const flip_card = dojo.place(flip_arr[0], flip_arr[1]);
		                    			const args = [flip_card, display_slot];
		                    			this.animationPromise(flip_card.firstElementChild, 'flip_transform', 'anim', null, false, true);
		                    			const card_anim = this.animationPromise(flip_card, 'asset_portaledge_to_display', 'anim', this.moveToNewParent(), false, true, ...args);

		                    			if (last_card[type] === card_idx) {
		                    				dojo.query('.flip_card').forEach(ele => { ele.style.visibility = 'visible'; });
											const portaledge_deck = flip_card.parentElement;
		                    				portaledge_deck.style.visibility = 'hidden';
		                    			}

		                    			await (async function() { return new Promise(resolve => setTimeout(resolve, 200)) })();

										// Refill Portaledge deck

		                    			if (refill && refill_portaledge[deck] && refill_portaledge[deck][1] === card_idx) {
											await card_anim;
		                    				const deck_ele = flip_arr[1];
		                    				await this.refillPortaledge(deck_ele, refill_portaledge);
		                    				this.updateTitlebar(_('Drawing Asset/s from the Portaledge'));
		                    			}

		                    			if (card_idx === cards.length) {
		                    				await (async function() { return new Promise(resolve => setTimeout(resolve, 800)) })();
											this.clicksOn();
		                    				resolve();
		                    			}
		                    			
		                    			card_idx ++;
		                    		}
		                    	});
		                    })();

		                    dojo.query('#asset_deck_draw .flip_card').forEach(ele => { ele.remove(); })
		                    for (const [card, display_slot, hand_slot, flip_arr] of cards) {

		                    	const card_ele = dojo.place(card, display_slot);
	                			const args = [card_ele, hand_slot];
								this.assetDisplayToHandCalc(card_ele, hand_slot);
	                			asset_display_to_hand.push(this.animationPromise.bind(null, card_ele, 'asset_display_to_hand', 'anim', this.moveToNewParent(), false, true, ...args));
		                    }

		                    if (share) { await (async function() { return new Promise(resolve => setTimeout(resolve, 500)) })(); }
		                    await this.animationPromise(portaledge, 'portaledge_close', 'anim', null, false, true);
	                		portaledge.style.marginRight = '';
		                	portaledge.style.display = '';

		                	await (async function() { return new Promise(resolve => setTimeout(resolve, 1000)) })();

		                	Promise.all(asset_display_to_hand.map((func) => { return func(); }))
		                    .then(() => {
								$('asset_deck_draw').style.zIndex = '';
								$('asset_deck_draw').style.display = '';

								this.updatePlayerResources(player_id, player_resources);
								this.handCount(player_id, hand_count);
								this.clicksOn();
								resolve();
		                    });
	        			
	        			} else {

		                    await this.animationPromise(portaledge, 'portaledge_close', 'anim', null, false, true);
		                    portaledge.querySelectorAll('.porta_minus').forEach(ele => { ele.remove(); });
							portaledge.querySelectorAll('.porta_plus').forEach(ele => { ele.remove(); });
							portaledge.querySelectorAll('.draw_num').forEach(ele => { ele.remove(); });
	                		portaledge.style.marginRight = '';
		                	portaledge.style.display = '';
							this.clicksOn();
	        				resolve();
	        			}

	                } else { // shouldn't animate

	                	cards_for_hand.map(card => { dojo.place(card[0], card[1]); });
						this.updateDiscardTopCard();

	                	portaledge.querySelectorAll('.porta_minus').forEach(ele => { ele.remove(); });
						portaledge.querySelectorAll('.porta_plus').forEach(ele => { ele.remove(); });
						portaledge.querySelectorAll('.draw_num').forEach(ele => { ele.remove(); });

	                	if (climbing_card_info && climbing_card_info.portaledge_all
	                	&& climbing_card_info.finished_portaledge.length+1 == Object.keys(game.gamedatas.players).length) {
	                		portaledge.style.marginRight = '';
			                portaledge.style.display = '';
	                	} else if (!climbing_card_info || !climbing_card_info.portaledge_all) {
	                		portaledge.style.marginRight = '';
			                portaledge.style.display = '';
	                	}
	                	const player_resources = this.getCurrentPlayerResources();
                    	for (let type of card_asset_types) {
                    		player_resources.skills[type]++;
                    	}
                    	for (let type of card_technique_types) {
	                    		player_resources.techniques[type]++;
	                    	}
                    	this.updatePlayerResources(player_id, player_resources);
                    	this.handCount(player_id, hand_count);
						this.clicksOn();
	                	resolve();
	                }
	            })
	        },

	        portaledgeOpponent: async function(player_id, asset_types, auto=false, hand_count, climbing_card_info=null, share=false, water=0, psych=0, last_card, refill_portaledge, bomber_anchor=false) {
    			
	        	return new Promise (async resolve => {
	                if (this.shouldAnimate()) {

	                	await this.updateWaterPsych(player_id, water, psych); // for resting state

	                	const hand_counter = $(`hand_counter_${player_id}`);
	        			let total_draw = Object.values(asset_types).reduce((acc, value) => acc + value);
	        			let current_draw = 1;

	                	if (total_draw > 0) {

	                		const refill = refill_portaledge.length != [] ? true : false;

		                	this.updateTitlebar(_('Drawing Asset/s from the Portaledge'));
		        			const portaledge = $('portaledge');

		        			if (auto || bomber_anchor) {
		        				portaledge.style.display = 'block';
			                    await this.animationPromise(portaledge, 'portaledge_open', 'anim', null, false, false);
			                    await (async function() { return new Promise(resolve => setTimeout(resolve, 300)) })();
		        			}

		        			await (async () => {
		        				return new Promise(async (resolve) => {
		        					
									let zIndex = 10;
		        					for (const [type, value] of Object.entries(asset_types)) {

		        						const deck_ele = $(`porta${type.toLowerCase()}`);
		        						const deck = deck_ele.id;
				        				for (let i=1; i<=value; i++) {

				        					const asset_back = dojo.place(game.bga.gameui.format_block('jstpl_asset_card', {
						                    				   CARD_ID : `00${i}`,
						                    				   EXTRA_CLASSES : 'opponent_draw',
						                    				   acX : 0,
						                    				   acY : 0,
						                    }), deck_ele);
											asset_back.style.zIndex = `${zIndex}`;
											zIndex--;

											hand_counter.style.zIndex = '1';
						                    const args = [asset_back, hand_counter, null, false, true];
						                    this.animationPromise(asset_back, 'asset_portaledge_to_counter', 'anim', this.moveToNewParent(), true, false, ...args);

											if (Object.keys(last_card).includes(type) && last_card[type] === i) {
						                    	dojo.query('.opponent_draw').forEach(ele => { ele.style.visibility = 'visible'; });
			                    				deck_ele.style.visibility = 'hidden';
			                    			}

											if (refill && refill_portaledge[deck] && refill_portaledge[deck][1] === i) {
				        						await this.refillPortaledge($(`porta${type}`), refill_portaledge);
				        						this.updateTitlebar(_('Drawing Asset/s from the Portaledge'));
				        					}
											deck_ele.style.visibility = '';

						                    await (async function() { return new Promise(resolve => setTimeout(resolve, 200)) })();

						                    if (current_draw === total_draw) {
						                    	await (async function() { return new Promise(resolve => setTimeout(resolve, 800)) })();
						                    	this.handCount(player_id, hand_count);
												hand_counter.style.zIndex = '';
						                    	resolve();
						                    }
						                    current_draw += 1;
				        				}
				        			}
		        				});
		        			})();

		                    await (async () => { return new Promise(resolve => setTimeout(resolve, 300)) })();
		                    if (share) { await (async function() { return new Promise(resolve => setTimeout(resolve, 500)) })(); }

		                    if (climbing_card_info && climbing_card_info.portaledge_all
		                    	&& climbing_card_info.finished_portaledge.length+1 == Object.keys(game.gamedatas.players).length) {
		                    		await this.animationPromise(portaledge, 'portaledge_close', 'anim', null, false, true);
		                    		portaledge.style.marginRight = '';
				                	portaledge.style.display = '';

							} else if (!climbing_card_info || !climbing_card_info.portaledge_all) {
								await this.animationPromise(portaledge, 'portaledge_close', 'anim', null, false, true);
								portaledge.style.marginRight = '';
								portaledge.style.display = '';
							}

		                    resolve();

	                	} else {

		                    await this.animationPromise($('portaledge'), 'portaledge_close', 'anim', null, false, true);
	                		$('portaledge').style.marginRight = '';
		                	$('portaledge').style.display = '';
	                		resolve();
	                	}

	                } else { // shouldn't animate
						this.updateWaterPsych(player_id, water, psych);
						this.updateDiscardTopCard();
	                	if (climbing_card_info && climbing_card_info.portaledge_all
	                	&& climbing_card_info.finished_portaledge.length+1 == Object.keys(game.gamedatas.players).length) {
	                		$('portaledge').style.marginRight = '';
			                $('portaledge').style.display = '';
	                	} else if (!climbing_card_info || !climbing_card_info.portaledge_all) {
	                		$('portaledge').style.marginRight = '';
			                $('portaledge').style.display = '';
	                	}
	                	this.handCount(player_id, hand_count);

	                	resolve();
	                }
	        	})
	        },

	        refillPortaledge: async function(deck_ele, refill_portaledge) {

				return new Promise(async (resolve) => {

					this.updateTitlebar(_('Refilling the Portaledge'));

					const deck = deck_ele.id;
    				const discard_num = refill_portaledge[deck][0];
    				const deck_num = 7 - discard_num;
					$('board').style.zIndex = '2';

					this.updateDiscardTopCard();
    				
    				for (let i=1; i<=discard_num; i++) {

    					let args;
    					const card_back_block = game.bga.gameui.format_block('jstpl_asset_card', {
    						CARD_ID : `temp_${i}`,
    						EXTRA_CLASSES : 'shuffle_back',
    						acX : 0,
    						acY : 0,
    					});

    					const card_back = dojo.place(card_back_block, $('asset_discard'));
    					card_back.style.visibility = 'visible';
    					card_back.style.position = 'absolute';
    					args = [card_back, deck_ele, 2];
    					this.animationPromise(card_back, 'asset_to_portaledge', 'anim', this.moveToNewParent(), false, true, ...args);
    					await (async function() { return new Promise(resolve => setTimeout(resolve, 100)) })();

    					if (i === 7) { await (async function() { return new Promise(resolve => setTimeout(resolve, 800)) })(); }
    				}

    				for (let i=1; i<=deck_num; i++) {

    					const card_back_block = game.bga.gameui.format_block('jstpl_asset_card', {
    						CARD_ID : `temp_${i}`,
    						EXTRA_CLASSES : 'shuffle_back',
    						acX : 0,
    						acY : 0,
    					});

    					const card_back = dojo.place(card_back_block, $('asset_deck'));
    					card_back.style.visibility = 'visible';
    					card_back.style.position = 'absolute';
    					const args = [card_back, deck_ele, 2];
    					this.animationPromise(card_back, 'asset_to_portaledge', 'anim', this.moveToNewParent(), false, true, ...args);
    					await (async function() { return new Promise(resolve => setTimeout(resolve, 100)) })();

    					if (discard_num + i === 7) { await (async function() { return new Promise(resolve => setTimeout(resolve, 800)) })(); }
    				}

    				const shuffle_backs = dojo.query('.shuffle_back');
    				let a_pair = Math.random() < 0.5;
    				let b_pair = Math.random() < 0.5;
    				let c_pair = Math.random() < 0.5;
    				if (!a_pair && !b_pair && !c_pair) {
    					const num = Math.floor(Math.random() * 3)
    					switch (num) {
    						case 0: a_pair = true; break;
    						case 1: b_pair = true; break;
    						case 2: c_pair = true; break;
    					}
    				}
					deck_ele.style.zIndex = '10';
    				for (let i=0; i<=shuffle_backs.length-1; i++) {

    					const card_back = shuffle_backs[i];
    					const card_rect = card_back.getBoundingClientRect();
    					let xTarget = card_rect.width / 2 + card_rect.width / 2 * Math.random();
    					if (i === 5 || i === 6) {
    						xTarget = card_rect.width * 0.8;
    					}
    					if ([0, 2, 4, 6].includes(i)) { xTarget *= -1; }

    					card_back.style.zIndex = `${i+1}`;
    					card_back.style.setProperty('--xTarget', `${xTarget}px`);
    					card_back.style.setProperty('--z', `${i+1}`);

    					switch (true) {

    						case i === 1 && a_pair: card_back.style.setProperty('--z', 2); break;
    						case i === 2 && a_pair: card_back.style.setProperty('--z', 1); break;
    						case i === 3 && b_pair: card_back.style.setProperty('--z', 4); break;
    						case i === 4 && b_pair: card_back.style.setProperty('--z', 3); break;
    						case i === 5: 			card_back.style.setProperty('--z', 6); break;
    						case i === 6: 			card_back.style.setProperty('--z', 5); break;
    					}

    					if ([0, 2, 4, 6].includes(i)) { this.animationPromise(card_back, 'portaledge_reshuffle_L', 'anim', null, false, true); }
    					else { this.animationPromise(card_back, 'portaledge_reshuffle_R', 'anim', null, false, true); }
    					
    					await (async function() { return new Promise(resolve => setTimeout(resolve, 30)) })();

    					if (i === 6) {
    						await (async function() { return new Promise(resolve => setTimeout(resolve, 1000)) })();
    						shuffle_backs.forEach(ele => { ele.remove(); });
    						deck_ele.style.visibility = 'visible';
							deck_ele.style.zIndex = '';
    						await (async function() { return new Promise(resolve => setTimeout(resolve, 500)) })();
							$('board').style.zIndex = '';
    						resolve();
    					}
    				}
				});
	        },

			updateDiscardTopCard: function() {

				const discard = $('asset_discard');
				discard.innerHTML = '';
				if (game.gamedatas.asset_discard_top_card) {
					const new_discard_id = game.gamedatas.asset_discard_top_card['id'];
					const new_discard_top_type_arg = game.gamedatas.asset_discard_top_card['type_arg'];
					const new_discard_top_card = game.gamedatas.asset_cards[new_discard_top_type_arg];
					dojo.place(game.bga.gameui.format_block('jstpl_asset_card', {
						CARD_ID : new_discard_id,
						EXTRA_CLASSES : '',
						acX : new_discard_top_card.x_y[0],
						acY : new_discard_top_card.x_y[1],
					}), discard);
				}
			},

			matchBoardAssets: async function() {

				const board_assets = game.gamedatas.board_assets;

				if (this.shouldAnimate() && !game.bga.players.isCurrentPlayerSpectator()) {

					let anims = [];
					// arrange root z-indices for proper front/back appearance during animation
					let changed_z_indices = [];
					const hand_ratio = $('hand_ratio');
					const hand_ratio_original_zIndex = hand_ratio.style.zIndex;
					hand_ratio.style.zIndex = '20';
					changed_z_indices.push([hand_ratio, hand_ratio_original_zIndex]);
					const board_ratio = $('game_play_area').querySelector('.board_ratio');
					const board_ratio_original_zIndex = board_ratio.style.zIndex;
					board_ratio.style.zIndex = '21';
					changed_z_indices.push([board_ratio, board_ratio_original_zIndex]);
					const spread_draw = $('spread_draw');
					const spread_draw_original_zIndex = spread_draw.style.zIndex;
					spread_draw.style.zIndex = '22';
					changed_z_indices.push([spread_draw, spread_draw_original_zIndex]);
					const asset_deck_draw = $('asset_deck_draw');
					const asset_deck_draw_original_zIndex = asset_deck_draw.style.zIndex;
					asset_deck_draw.style.zIndex = '23';
					changed_z_indices.push([asset_deck_draw, asset_deck_draw_original_zIndex]);
					
					for (const player_id of Object.keys(board_assets)) {

						if (this.notAZombie(player_id)) {
							const player = game.gamedatas.players[player_id];
							const character_id = player.character;
	            			const character = game.gamedatas.characters[character_id];
							const player_board = board_assets[player_id];
							for (const type of Object.keys(player_board)) {
								const tucked_num = Object.keys(game.gamedatas.board_assets[player_id][type]['tucked']).length;
								const tucked_counter = $(`${character.name}_${type}_counter`);
								if (tucked_num && tucked_counter && tucked_counter.style.display === '') {
									tucked_counter.style.display = 'block';
								}
							}
							const board_ele = $(`asset_board_${player_id}`);
							const type_moved = {'gear' : 0, 'face' : 0, 'crack' : 0, 'slab' : 0};
							for (const type of Object.keys(player_board)) {

								const type_board = player_board[type];

								const tucked_counter_img = board_ele.querySelector(`.board_${type}_counter > .asset_counter_img`);
								for (let i=1; i<=5; i++) {

									const slot = board_ele.querySelector(`.${type}_${i}`);
									const expected_id = type_board[i] ? Object.keys(type_board[i])[0] : null;
									const current_id = slot && slot.firstElementChild ? slot.firstElementChild.id.slice(-3).replace(/^\D+/g, '') : null;

									if (expected_id != undefined && expected_id != current_id) {
										let expected_card = $(`asset_card_${expected_id}`);
										if (expected_card) {
											expected_card.classList.add('played_asset');
											const in_hand = expected_card.parentElement.parentElement.id === 'assets_wrap';
											const in_display = expected_card.parentElement.classList.contains('draw_wrap') ||
															   expected_card.parentElement.classList.contains('spread_wrap');
											const args = in_hand ? [expected_card, slot, null, false, true] : [expected_card, slot];
											const card_origin = expected_card.parentElement;
											slot.append(expected_card);
											const dest_width = expected_card.getBoundingClientRect().width;
											const dest_height = expected_card.getBoundingClientRect().height;
											card_origin.append(expected_card);
											expected_card.style.setProperty('--dw', `${dest_width}px`);
											expected_card.style.setProperty('--dh', `${dest_height}px`);
											const card_original_zIndex = expected_card.style.zIndex;
											const parent_original_zIndex = expected_card.parentElement.style.zIndex;
											expected_card.style.zIndex = `${i+1+10}`;
											expected_card.parentElement.style.zIndex = `${i+1+10}`;
											changed_z_indices.push(
												[expected_card, card_original_zIndex],
												[expected_card.parentElement, parent_original_zIndex]
											);
											if (in_hand) {
												anims.push(this.animationPromise.bind(this, expected_card, 'asset_hand_to_board', 'anim', this.moveToNewParent(), false, true, ...args));
											} else if (in_display) {
												anims.push(this.animationPromise.bind(this, expected_card, 'asset_board_to_board', 'anim', this.moveToNewParent(), false, true, ...args));
											} else {
												anims.push(this.animationPromise.bind(this, expected_card, 'asset_board_to_board', 'anim', this.moveToNewParent(), false, true, ...args));
											}
										}
										else { // tucked card
											const card_ele = dojo.place(game.bga.gameui.format_block('jstpl_asset_card', {
												CARD_ID : expected_id,
												EXTRA_CLASSES : 'played_asset flipped',
												acX : 0,
												acY : 0,
											}), tucked_counter_img);
											const args = [card_ele, slot];
											slot.append(card_ele);
											const dest_width = card_ele.getBoundingClientRect().width;
											const dest_height = card_ele.getBoundingClientRect().height;
											tucked_counter_img.append(card_ele);
											card_ele.style.setProperty('--dw', `${dest_width}px`);
											card_ele.style.setProperty('--dh', `${dest_height}px`);
											const tucked_counter = card_ele.parentElement.parentElement;
											const tucked_counter_original_zIndex = tucked_counter.style.zIndex;
											tucked_counter.style.zIndex = `${-700 + i + 2}`;
											changed_z_indices.push([tucked_counter, tucked_counter_original_zIndex]);
											anims.push(this.animationPromise.bind(this, card_ele, 'asset_tucked_to_board', 'anim', this.moveToNewParent(), false, true, ...args));
											type_moved[type]++;
										}
										
									}
								}
								for (const [id, type_arg] of Object.entries(type_board['tucked'])) {
									const card_ele = $(`asset_card_${id}`);
									if (card_ele) {
										const in_hand = card_ele.parentElement.parentElement.id === 'assets_wrap';
										const args = [card_ele, tucked_counter_img];
										const card_origin = card_ele.parentElement;
										tucked_counter_img.append(card_ele);
										const dest_width = card_ele.getBoundingClientRect().width;
										const dest_height = card_ele.getBoundingClientRect().height;
										card_origin.append(card_ele);
										card_ele.style.setProperty('--dw', `${dest_width}px`);
										card_ele.style.setProperty('--dh', `${dest_height}px`);
										if (in_hand) {
											anims.push(this.animationPromise.bind(this, card_ele, 'asset_hand_to_tucked', 'anim', this.moveToNewParent(), true, false, ...args));
										} else {
											anims.push(this.animationPromise.bind(this, card_ele, 'asset_board_to_tucked', 'anim', this.moveToNewParent(), true, false, ...args));
										}
									}
								}
							}
							for (const [type, num] of Object.entries(type_moved)) {
								if (num > 0) {
									const type_num_ele = $(`asset_board_${player_id}`).querySelector(`.board_${type}_counter > .asset_counter_num`);
									const current_num = Number(type_num_ele.innerHTML);
									type_num_ele.innerHTML = current_num - num;
								}
							}
						}
					}
					await Promise.all(anims.map(func => { return func(); }))
					.then(() => {
						for (const player_id of Object.keys(board_assets)) {
							const player = game.gamedatas.players[player_id];
							const character_id = player.character;
	            			const character = game.gamedatas.characters[character_id];
							const player_board = board_assets[player_id];
							for (const type of Object.keys(player_board)) {
								const tucked_num = Object.keys(game.gamedatas.board_assets[player_id][type]['tucked']).length;
								const tucked_counter = $(`${character.name}_${type}_counter`);
								if (tucked_num && tucked_counter && tucked_counter.style.display === '') {
									tucked_counter.style.display = 'block';
								}
								else if (tucked_counter && tucked_counter.style.display === 'block') {
									if (tucked_num == 0) { tucked_counter.style.display = ''; }
									else { 
										const tucked_num_ele = dojo.query(`#${tucked_counter.id} > .asset_counter_num`);
										tucked_num_ele.innerHTML = String(tucked_num);
									}
								}
							}
						}
					})
					.then(() => {
						for (const [ele, zIndex] of changed_z_indices) { ele.style.zIndex = zIndex; }
					});
				}
				else { // shouldn't animate

					for (const player_id of Object.keys(board_assets)) {

						if (this.notAZombie(player_id)) {
							const player = game.gamedatas.players[player_id];
							const character_id = player.character;
	            			const character = game.gamedatas.characters[character_id];
							const player_board = board_assets[player_id];
							const board_ele = $(`asset_board_${player_id}`);
							const type_moved = {'gear' : 0, 'face' : 0, 'crack' : 0, 'slab' : 0};
							for (const type of Object.keys(player_board)) {

								const type_board = player_board[type];
								for (let i=1; i<=5; i++) {

									const slot = board_ele.querySelector(`.${type}_${i}`);
									const expected_id = type_board[i] ? Object.keys(type_board[i])[0] : null;
									const current_id = slot && slot.firstElementChild ? slot.firstElementChild.id.slice(-3).replace(/^\D+/g, '') : null;

									if (expected_id !== current_id) {
										let expected_card = $(`asset_card_${expected_id}`);
										if (expected_card) { slot.append(expected_card); }
										else if (expected_id != null) {
											dojo.place(game.bga.gameui.format_block('jstpl_asset_card', {
												CARD_ID : expected_id,
												EXTRA_CLASSES : 'played_asset flipped',
												acX : 0,
												acY : 0,
											}), slot);
											type_moved[type]++;
										}
									}
								}

								const tucked_num = Object.keys(game.gamedatas.board_assets[player_id][type]['tucked']).length;
								const tucked_counter = $(`${character.name}_${type}_counter`);
								if (tucked_num && tucked_counter && tucked_counter.style.display === '') {
									tucked_counter.style.display = 'block';
								}
								else if (tucked_counter && tucked_counter.style.display === 'block') {
									if (tucked_num == 0) { tucked_counter.style.display = ''; }
									else { 
										const tucked_num_ele = dojo.query(`#${tucked_counter.id} > .asset_counter_num`);
										tucked_num_ele.innerHTML = String(tucked_num);
									}
								}
							}
							for (const [type, num] of Object.entries(type_moved)) {
								if (num > 0) {
									const type_num_ele = $(`asset_board_${player_id}`).querySelector(`.board_${type}_counter > .asset_counter_num`);
									const current_num = Number(type_num_ele.innerHTML);
									type_num_ele.innerHTML = current_num - num;
								}
							}
						}
					}
				}			
			},

	        countAssetBoardColumn: function(player_id, type) {

				const character_id = game.gamedatas.players[player_id]['character'];

				let count = 0;

				if (!(character_id === '2' && type === 'gear')) {
					for (let i=1; i<=3; i++) {
						count += document.querySelector(`#asset_board_${player_id} .${type}_${i}`).childElementCount;
					}
				}
				if (
					   !(character_id === '2' && type === 'gear') // Free Soloist
					&& !(character_id === '6' && type != 'gear') // Young Prodigy
				) {
					count += document.querySelector(`#asset_board_${player_id} .${type}_4`).childElementCount;
				}
				if (character_id === '6' && type === 'gear') { // Young Prodigy
					count += document.querySelector(`#asset_board_${player_id} .${type}_5`).childElementCount;
				}

	        	return count;
	        },

	        decrementTuckedNum: function(num_ele) {

                const old_num = Number(num_ele.innerHTML);
                num_ele.innerHTML = `${old_num - 1}`;
	        },

			initSummitBetaToken: function(ele, type_arg) {

				switch (type_arg) {

					// any time tokens
					case '1': ele.firstElementChild.onclick = game.onSummitBetaRerack.bind(game); break;
					case '4': ele.firstElementChild.onclick = game.onSummitBetaEnergyDrink.bind(game); break;
					case '7': ele.firstElementChild.onclick = game.onSummitBetaSimulClimb.bind(game); break;
					case '9': ele.firstElementChild.onclick = game.onSummitBetaBomberAnchor.bind(game); break;

					// specific time tokens
					case '2': ele.firstElementChild.onclick = game.onSummitBetaBorrowedRack.bind(game); break;
					case '3': ele.firstElementChild.onclick = game.onSummitBetaJumar.bind(game); break;
					case '5': ele.firstElementChild.onclick = game.onSummitBetaExtraWater.bind(game); break;
					case '8': ele.firstElementChild.onclick = game.onSummitBetaGuidebook.bind(game); break;
					case '10': ele.firstElementChild.onclick = game.onSummitBetaJesusPiece.bind(game); break;
					case '11': ele.firstElementChild.onclick = game.onSummitBetaLuckyChalkbag.bind(game); break;
				}
			},

			enableSummitBetaTokens: function(state=false) {

				if (game.bga.players.isCurrentPlayerActive()) {

					this.disableSummitBetaTokens();

					let enabled = 0;
					dojo.query('#assets_wrap .summit_beta').forEach(ele => {

						const id = ele.id.slice(-3).replace(/^\D+/g, '');
						const type_arg = game.gamedatas.token_identifier[id];
						const pre_enabled = enabled;

						// Rerack, Energy Drink, Simul Climb, & Bomber Anchor
						if (['1', '4', '7', '9'].includes(type_arg)) {
							ele.firstElementChild.style.display = 'inline-block';
							ele.classList.add('selectable_token');
							enabled++;
						}

						switch (state) {

							case 'climb_pitch':

								// Borrowed Rack
								if (type_arg == 2 && game.character_id === '2' && document.querySelector('.any_skill_wrap')) {
									const pitch_num = document.querySelector('.selected_pitch').nextElementSibling.classList[1].slice(1);
                    				const pitch = game.gamedatas.pitches[pitch_num];
									if (pitch.requirements.gear > 0) {
										ele.firstElementChild.style.display = 'inline-block';
										ele.classList.add('selectable_token');
										enabled++;
										break;
									}
								}
								else if (type_arg == 2 && document.querySelector('.gear_wrap')) {
									ele.firstElementChild.style.display = 'inline-block';
									ele.classList.add('selectable_token');
									enabled++;
									break;
								}

								// Jumar
								if (type_arg == 3) {
									let already_climbed = false;
									let selected_pitch = dojo.query('.selected_pitch')[0].nextElementSibling;
									let selected_hex = selected_pitch.id.slice(-2).replace(/^\D+/g, '');
									for (const [player, pitch_list] of Object.entries(game.gamedatas.pitch_tracker)) {
										if (player != this.player_id && pitch_list.includes(`${selected_hex}`)) {
											already_climbed = true;
										}
									}
									if (already_climbed) {
										ele.firstElementChild.style.display = 'inline-block';
										ele.classList.add('selectable_token');
										enabled++;
									}
									else {
										ele.firstElementChild.style.display = 'none';
										ele.classList.remove('selectable_token');
									}
									break;
								}

								// Extra Water
								if (type_arg == 5 && dojo.query('.water_wrap').length != 0) {
									ele.firstElementChild.style.display = 'inline-block';
									ele.classList.add('selectable_token');
									enabled++;
									break;
								}

								// Guidebook
								if (type_arg == 8) {
									ele.firstElementChild.style.display = 'inline-block';
									ele.classList.add('selectable_token');
									enabled++;
									break;
								}
								break;

							// Jesus Piece
							case 'select_climbing_choice':

								const climbing_card_id = $('climbing_slot').firstElementChild.id.slice(-3).replace(/^\D+/g, '');
								const climbing_card_type_arg = game.gamedatas.climbing_card_identifier[climbing_card_id];
								const climbing_card = game.gamedatas.climbing_cards[climbing_card_type_arg];
								const choice = dojo.query('.selected_choice')[0].classList[1];
								const cost = climbing_card[`${choice}_args`]['cost'];

								if (type_arg == 10) {

									if ( ['updateWaterPsych', 'discard'].includes(cost)
										|| ( ['23', '26'].includes(climbing_card_type_arg) && choice === 'b')
										|| ( ['25', '65', '68'].includes(climbing_card_type_arg) && choice === 'a')
										|| ( ['31', ,'45', '53'].includes(climbing_card_type_arg) && choice === 'b')
									   ) {

										   ele.firstElementChild.style.display = 'inline-block';
										   ele.classList.add('selectable_token');
										   enabled++;
										   break;
								   }

								   else if (climbing_card_type_arg === '55' && choice === 'a') {

										const current_pitch_ele = $(`meeple_${game.bga.players.getCurrentPlayerId()}`).parentElement;
										const pitch_type_arg = current_pitch_ele.classList[1].slice(1);
										const pitch = game.gamedatas.pitches[pitch_type_arg];
										const sunny = !pitch.shade;
										if (sunny) {
											ele.firstElementChild.style.display = 'inline-block';
											ele.classList.add('selectable_token');
											enabled++;
										}
								   }
								}
								break;

							case 'select_opponent':
								if (type_arg == 10 && $('climbing_discard_straightened').firstElementChild) {
									ele.firstElementChild.style.display = 'inline-block';
									ele.classList.add('selectable_token');
									enabled++;
									break;
								}
							break;

							case 'risk_summit_beta':
								if (type_arg == 11) {
									ele.firstElementChild.style.display = 'inline-block';
									ele.classList.add('selectable_token');
									enabled++;
									break;
								}
						}

						// if (enabled > pre_enabled) { ele.parentElement.style.marginRight = '2vmin'; }
					});

					game.enabled_summit_beta_tokens = enabled;
					if (enabled && game.bga.players.isCurrentPlayerActive() && dojo.query('#available_sb_message').length === 0) {
						$('generalactions').lastElementChild.insertAdjacentHTML('afterend', `<span id="available_sb_message" class="msg">${_('You have available<br>Summit Beta Tokens')}</span`);
					}
				}
			},

			disableSummitBetaTokens: function() {

				if (game.bga.gameui.getActivePlayerId() == game.bga.players.getCurrentPlayerId()) {

					dojo.query('.selected_token.summit_beta').forEach(ele => {

						ele.firstElementChild.style.border = '';
                		ele.firstElementChild.style.boxShadow = '';
					});
					dojo.query('.selectable_token').forEach(ele => { ele.parentElement.style.marginRight = ''; });
					dojo.query('#assets_wrap .summit_beta').forEach(ele => {
						ele.firstElementChild.style.display = 'none';
						ele.classList.remove('selectable_token');
					} );

					if ($('available_sb_message')) { $('available_sb_message').remove(); }
				}
			},

			resetStateOnSummitBeta: function(summit_beta_type_arg=null, current_state=game.gamedatas.current_state) {

				if ($('show_hide_card_button') && $('show_hide_card_button').classList.contains('shown')) {
					$('show_hide_card_button').click();
				}
				game.bga.gameui.removeActionButtons();
				dojo.query('#asset_deck > .draw_button').forEach(ele => { ele.remove(); });
				dojo.query('#asset_deck > #draw_num').forEach(ele => { ele.remove(); });
				dojo.query('#assets_wrap .asset').forEach(ele => { ele.classList.remove('cursor'); });

				let sb_token = null;
				if (summit_beta_type_arg) {
					const id = Object.keys(game.gamedatas.token_identifier).find(key => game.gamedatas.token_identifier[key] === summit_beta_type_arg);
                    sb_token = $(`summit_beta_${id}`);
				}

				dojo.query('.cursor').forEach(ele => {
					if (ele.parentElement != sb_token) {
						this.clicks.push(ele);
						ele.style.pointerEvents = 'none';
					}
				});
				dojo.query('.selectable').forEach(ele => {
					ele.classList.remove('selectable');
					if (ele.id != 'asset_deck') { ele.style.pointerEvents = 'none'; }
				});
				dojo.query('#assets_wrap .selectable_token').forEach(ele => { ele.style.pointerEvents = ''; });
				dojo.query('.selected_asset').forEach(ele => { ele.classList.remove('selected_asset'); });
				dojo.query('.selected_resource').forEach(ele => { ele.classList.remove('selected_resource'); });
				dojo.query('.selectable_wrap').forEach(ele => { ele.classList.remove('selectable_wrap'); });
				dojo.query('.draw_num').forEach(ele => { ele.remove(); });
				
				switch (current_state) {
					case 'climbOrRest':
						dojo.query('.selected_pitch').forEach(ele => {
							ele.classList.remove('selected_pitch');
							ele.classList.add('available_pitch');
						});
						dojo.query('.selected_token').forEach(ele => {
							if (ele !== sb_token) {
								ele.classList.remove('selected_token', 'selectable_token');
								ele.parentElement.classList.remove('selected_token_wrap');
							}
						});
						break;
					
					case 'selectPortaledge':
					case 'resting':
						dojo.query('#portaledge .cursor').forEach(ele => {
							if (!ele.classList.contains('rest_click')) { ele.remove(); }
						});
						break;

					case 'chooseSummitBetaToken':
						dojo.query('#summit_pile .selected_token').forEach(ele => { ele.classList.remove('selected_token'); });
						break;
				}
				
				for (const ele of game.trade_handlers) { ele.onclick = null; }
				game.trade_handlers = [];
				for (const ele of game.asset_selection_handlers) { ele.onclick = null; }
				game.asset_selection_handlers = [];
				for (const ele of game.asset_handlers) { ele.onclick = null; }
				game.asset_handlers = [];
				game.unnecessary_requirements = 0;
			},

			getHandSummitBetaTokens: function(asArray = false) {
				if (asArray) {
					// Return a stable list of IDs based on the sequence key (1, 2...)
					const tracker = game.gamedatas.player_token_tracker;
					return Object.keys(tracker)
						.sort((a, b) => parseInt(a) - parseInt(b))
						.map(key => tracker[key]);
				}
				let hand_sb_tokens = {};
				for (const id of Object.values(game.gamedatas.player_token_tracker)) {
					const type_arg = game.gamedatas.token_identifier[id];
					hand_sb_tokens[id] = type_arg;
				}
				return hand_sb_tokens;
			},

			discardPlayedSummitBetaTokens: async function(summit_beta_type_args=false) {

				if (game.bga.players.isCurrentPlayerActive()) { 

					return new Promise(async (resolve) => {

						const total_sb_tokens = dojo.query('#assets_wrap .summit_beta.selected_token').length;
						let current_sb_token = 1;
						for (let token_ele of dojo.query('#assets_wrap .summit_beta')) {

							if (token_ele.classList.contains('selected_token')) {
								if (dojo.query(`#${token_ele.id} > #sb_skills_wrapper`).length === 1) { $('sb_skills_wrapper').remove(); }

								if (this.shouldAnimate()) {

									token_ele.classList.remove('selected_token', 'selectable_token');
									token_ele.firstElementChild.classList.remove('click', 'cursor');
									const args = [token_ele, $('summit_discard'), null, false, true];

									this.updateTitlebar(_('Discarding Summit Beta Token/s'));
									await this.animationPromise(token_ele, 'token_hand_to_discard', 'anim', this.moveToNewParent(), false, true, ...args);
									if (current_sb_token === total_sb_tokens) { resolve(); }
									else { current_sb_token++; }
								}

								else { // shouldn't animate
								
									const token_ele = dojo.query('.selected_token')[0];
									token_ele.classList.remove('selected_token', 'selectable_token');
									token_ele.firstElementChild.classList.remove('click', 'cursor');
									$('summit_discard').replaceChildren();
									$('summit_discard').append(token_ele);
									if (current_sb_token === total_sb_tokens) { resolve(); }
									else { current_sb_token++; }
								}

								game.enabled_summit_beta_tokens--;
            					if (game.enabled_summit_beta_tokens < 1 && document.getElementById('available_sb_message')) {
									document.getElementById('available_sb_message').remove();
								}
							}
						}
						resolve();
					});
				}

				else {

					return new Promise(async (resolve) => {

						let idx = 1;
						let counter_to_display = [];
						let display_to_discard = [];
						const player_id = game.bga.gameui.getActivePlayerId();
						const tokens = game.gamedatas.token_identifier;

						if (!summit_beta_type_args || summit_beta_type_args.length === 0) { resolve(); }
						else { $('token_display').style.display = 'flex'; }

						const hand_counter = $(`hand_counter_${player_id}`);
						for (const type_arg of summit_beta_type_args) {

							const token_id = Object.keys(tokens).find(key => tokens[key] === type_arg);
							const token = game.gamedatas.summit_beta_tokens[type_arg];
							const token_ele = dojo.place(game.bga.gameui.format_block('jstpl_summit_beta', {
								TOKEN_ID : token_id,
								sbX : token.x_y[0],
								sbY : token.x_y[1],
							}), hand_counter);
							this.summitBetaTooltip(token_ele.id, type_arg);
		
							if (this.shouldAnimate()) {
		
								this.updateTitlebar(_('Discarding Summit Beta Token/s'));
								const destination = $(`token_display_${idx}`);
								destination.append(token_ele);
								const end_pos = token_ele.getBoundingClientRect();
								token_ele.style.setProperty('--dw', `${end_pos.width}px`);
								token_ele.style.setProperty('--dh', `${end_pos.height}px`);
								hand_counter.append(token_ele);

								let args = [token_ele, $(`token_display_${idx}`), null, false, true];
								counter_to_display.push(this.animationPromise.bind(null, token_ele, 'token_counter_to_display', 'anim', this.moveToNewParent(), false, true, ...args));
								args = [token_ele, $('summit_discard')];
								display_to_discard.push(this.animationPromise.bind(null, token_ele, 'token_display_to_discard', 'anim', this.moveToNewParent(), false, true, ...args));

								Promise.all(counter_to_display.map(func => { return func(); }))
								.then(() => { return new Promise(resolve => setTimeout(resolve, 1000)) })
								.then(() => Promise.all(display_to_discard.map(func => { return func();})))
								.then(() => {
									const summit_discard = $('summit_discard');
									while (summit_discard.childElementCount > 1) { summit_discard.removeChild(summit_discard.firstElementChild); }
									$('token_display').style.display = '';
									resolve();
								});
							}

							else { // shouldn't animate
							
								$('summit_discard').append(token_ele);
								$('token_display').style.display = '';
								resolve();
							}
						}
					});
				}
			},

			cleanAssetDiscardPile: function() {

				const discard_pile = $('asset_discard');
				while (discard_pile.childElementCount > 1) { discard_pile.removeChild(discard_pile.firstElementChild); }
			},

			cleanClimbingDiscardPile: function() {

				const discard_pile = $('climbing_discard_90');
				while (discard_pile.childElementCount > 1) { discard_pile.removeChild(discard_pile.firstElementChild); }
			},

			cleanSummitBetaDiscardPile: function() {

				const discard_pile = $('summit_discard');
				while (discard_pile.childElementCount > 1) { discard_pile.removeChild(discard_pile.firstElementChild); }
			},

			updateRequirementsForSB: function() {

				const check_requirements = this.checkRequirements();
				const pitch_requirements = check_requirements[1];
				game.pitch_requirements = pitch_requirements;
				const requirements_met = this.checkPotential();

				let button = null;
				if ($('confirm_button')) { button = $('confirm_button'); }
				else if ($('confirm_requirements_button')) { button = $('confirm_requirements_button'); }
				else if ($('risk_it_button')) { button = $('risk_it_button'); }

				if (button.id === 'confirm_requirements_button' && requirements_met === 1) {

					$('confirm_requirements_button').remove();
					game.bga.gameui.addActionButton('risk_it_button', _('Risk it'), (evt) => game.onConfirmRequirements(evt), null, false, 'white');
					button = $('risk_it_button');
					button.classList.add('disabled');
					$('generalactions').insertBefore(button, $('generalactions').firstChild);
					if (!$('risk_it_message')) { $('generalactions').lastElementChild.insertAdjacentHTML('afterend',
						`<span id="risk_it_message" class="msg">${_('You may<br>risk it')}</span>`
					); }
				}

				else if (button.id === 'risk_it_button' && requirements_met === true && game.character_id != '8') {

					$('risk_it_button').remove();
					if ($('risk_it_message')) { $('risk_it_message').remove(); }
					game.bga.gameui.addActionButton('confirm_requirements_button', _('Climb'), (evt) => game.onConfirmRequirements(evt), null, false, 'white');
					const button = $('confirm_requirements_button');
					button.classList.add('disabled');
					$('generalactions').insertBefore(button, $('generalactions').firstChild);
				}

				else if (button.id === 'confirm_button') {
					if (requirements_met === true) {
						button.classList.remove('disabled');
						dojo.query('#requirements_message').forEach(ele => { ele.remove(); });
                   		dojo.query('#risk_it_message').forEach(ele => { ele.remove(); });
						return true;
					}
					else if (requirements_met === 1) {
						button.classList.remove('disabled');
						dojo.query('#requirements_message').forEach(ele => { ele.remove(); });
						if (!$('risk_it_message')) { $('generalactions').lastElementChild.insertAdjacentHTML('afterend',
							`<span id="risk_it_message" class="msg">${_('You may<br>risk it')}</span>`
						); }
						return false;
					}					
				}
				else if (game.extra_water_requirements && $('confirm_requirements_button') && missing_requirements > 1) { return true; }
			},

			checkRequirements: function() {

				const selected_pitch = dojo.query('.selected_pitch')[0].nextElementSibling;
				const pitch_num = selected_pitch.classList[selected_pitch.classList.length-1].slice(-2).replace(/^\D+/g, '');
				const pitch_requirements = JSON.parse(JSON.stringify(game.gamedatas.pitches[pitch_num]['requirements']));

				for (let type of game.ignore_types) {
					pitch_requirements[type]--;
				}

				// character conversions

				// Rope Gun
				if (game.character_id === '1' && pitch_requirements.water > 0) { pitch_requirements.water--; }

				// Free Soloist
				if (game.character_id === '2') {
					const gear = pitch_requirements.gear;
					for (let i=1; i<=gear; i++) {
						pitch_requirements.gear--;
						pitch_requirements.any_skill++;
					}
				}

				// Bold Brit
				if (game.character_id === '7' && pitch_requirements.gear > 1) { pitch_requirements['gear'] = 1; }

				// Dirtbag
				if (document.querySelector('.dirtbag_converted')) {
					const converted_icon = document.querySelector('.dirtbag_converted');
					const classlist = converted_icon.classList;
					const has_border = classlist[classlist.length-1] === 'has_border' ? true : false;
					const type = has_border ? classlist[classlist.length-2].slice(4) : classlist[classlist.length-1].slice(4);
					pitch_requirements[type]--;
					pitch_requirements['gear']++;
				}

				// Overstoker
				if (document.querySelector('.overstoker_converted')) {
					const converted_icon = document.querySelector('.overstoker_converted');
					const classlist = converted_icon.classList;
					const has_border = classlist[classlist.length-1] === 'has_border' ? true : false;
					const type = has_border ? classlist[classlist.length-2].slice(4) : classlist[classlist.length-1].slice(4);
					pitch_requirements[type]--;
					pitch_requirements['psych']++;
				}

				// Crag Mama
				if (document.querySelector('.crag_mama_selected') && document.querySelector('.crag_mama_selected').classList.length > 2) {
					const button = document.querySelector('.crag_mama_selected');
					const classlist = button.classList;
					const has_border = classlist[classlist.length-1] === 'has_border' ? true : false;
					const type = has_border ? classlist[classlist.length-3].slice(4) : classlist[classlist.length-2].slice(4);
					pitch_requirements[type]--;
				}

				// Bionic Woman
				if (document.querySelector('.bionic_woman_converted')) {
					const converted_icon = document.querySelector('.bionic_woman_converted');
					const classlist = converted_icon.classList;
					const has_border = classlist[classlist.length-1] === 'has_border' ? true : false;
					const type = has_border ? classlist[classlist.length-2].slice(4) : classlist[classlist.length-1].slice(4);
					pitch_requirements[type]--;
					pitch_requirements['any_skill']++;
				}

				this.sanitizeHand();
				const selected_resources = {
					'gear' : 0,
					'face' : 0,
					'crack' : 0,
					'slab' : 0,
					'any_skill' : 0,
				};

				if (game.resources['water'] >= pitch_requirements['water']) { selected_resources['water'] = pitch_requirements['water']; }
				else if (pitch_requirements['water'] > 0) { selected_resources['water'] = game.resources['water']; }
				else selected_resources['water'] = 0;
				if (game.resources['psych'] >= pitch_requirements['psych']) { selected_resources['psych'] = pitch_requirements['psych']; }
				else if (pitch_requirements['psych'] > 0) { selected_resources['psych'] = game.resources['psych']; }
				else selected_resources['psych'] = 0;

				dojo.query('.selected_resource').forEach(ele => {
					const id = ele.id.slice(-3).replace(/^\D+/g, '');
					const type_arg = game.gamedatas.asset_identifier[id];
					const type = this.getAssetType(type_arg);
					if (selected_resources[type] >= pitch_requirements[type] && type != 'gear') { selected_resources['any_skill']++; }
					else { selected_resources[type]++; }
				});

				dojo.query('.selected_token').forEach(ele => {

					if (!ele.classList.contains('summit_beta')) {

						const type = ele.id.slice(0, 5).replace(/_/g, '');
						if (selected_resources[type] >= pitch_requirements[type] && type != 'gear') { selected_resources['any_skill']++; }
						else { selected_resources[type]++; }
					}
				});

				dojo.query('.selected_gear_border').forEach(ele => { selected_resources['gear']++; });

				// Summit Beta tokens

				if (game.borrowed_rack_requirements) { // Borrowed Rack
					if (game.character_id === '2') { selected_resources['any_skill'] += game.gamedatas.pitches[pitch_num]['requirements']['gear']; }
					else { selected_resources['gear'] += pitch_requirements['gear']; }
				}

				if (game.extra_water_requirements) { selected_resources['water'] = pitch_requirements['water']; } // Extra Water

				if (game.jumar_requirements) { // Jumar
					selected_resources['face'] += pitch_requirements['face'];
					selected_resources['crack'] += pitch_requirements['crack'];
					selected_resources['slab'] += pitch_requirements['slab'];
					selected_resources['any_skill'] += pitch_requirements['any_skill'];
				}

				if (dojo.query('.selected_skill').length === 1) { // Guidebook

					const skill_type = dojo.query('.selected_skill')[0].id.slice(3);
					const idx = skill_type === game.guidebook_requirements ? game.guidebook_requirements : skill_type;
					if (selected_resources[idx] >= pitch_requirements[idx]) { selected_resources['any_skill']++; }
					else { selected_resources[idx]++; }
				}

				return [selected_resources, pitch_requirements];
			},

			checkPotential: function() {

				const pitch = $('pitches').querySelector('.selected_pitch').nextElementSibling;
				const pitch_num = pitch.classList[pitch.classList.length-1].slice(-2).replace(/^\D+/g, '');
				const pitch_requirements = game.pitch_requirements;

				const available_face = game.resources['skills']['face'] + game.resources['permanent_skills']['face'];
				const available_crack = game.resources['skills']['crack'] + game.resources['permanent_skills']['crack'];
				const available_slab = game.resources['skills']['slab'] + game.resources['permanent_skills']['slab'];

				let requirements_met = 0;
				const all_skills = available_face + available_crack + available_slab;
				const skill_requirements = pitch_requirements['face'] + pitch_requirements['crack'] + pitch_requirements['slab'] + pitch_requirements['any_skill'];
				for (const [type, value] of Object.entries(pitch_requirements)) {

					if (type == 'any_skill' && value > 0) {

						let extra_skills = 0;
						const extra_face = available_face - pitch_requirements['face'];
						const extra_crack = available_crack - pitch_requirements['crack'];
						const extra_slab = available_slab - pitch_requirements['slab'];
						for (const extra of [extra_face, extra_crack, extra_slab]) {
							if (extra > 0) { extra_skills += extra; }
						}
						const missing_requirements = extra_skills - value;
						if (missing_requirements < 0) { requirements_met += Math.abs(missing_requirements); }
					}

					else if (['gear', 'face', 'crack', 'slab'].includes(type) && value > 0) {

						const missing_requirements = (game.resources['skills'][type] + game.resources['permanent_skills'][type]) - value;
						if (missing_requirements < 0) { requirements_met += Math.abs(missing_requirements); }
					}

					else if (type === 'water' && value > 0) {
						const missing_requirements = game.resources['water'] - pitch_requirements.water; 
						if (missing_requirements < 0) { requirements_met += Math.abs(missing_requirements); }
					}
					else if (type === 'psych' && value > 0) {
						const missing_requirements = game.resources['psych'] - pitch_requirements.psych; 
						if (missing_requirements < 0) { requirements_met += Math.abs(missing_requirements); }
					}
				}

				// Dirtbag
				if (game.character_id === '3' && requirements_met > 0 && game.resources['skills']['gear'] + game.resources['permanent_skills']['gear'] > pitch_requirements['gear']) {
					requirements_met--;
				}

				// Overstoker
				if (game.character_id === '5' && game.resources['psych'] > pitch_requirements['psych']) {
					requirements_met--;
				}

				// Phil
				if (game.character_id === '8' && requirements_met === 0) {
					requirements_met = 1;
					game.phil = true;
				}

				// Crag Mama
				if (game.character_id === '9') {
					const cutoff = game.board === 'desert' ? 21 : 27;
            		const hex_num = pitch.id.slice(-2).replace(/^\D+/g, '');
					if (hex_num <= cutoff) {
						const face = game.resources['skills']['face'] + game.resources['permanent_skills']['face'] - pitch_requirements['face'];
						const crack = game.resources['skills']['crack'] + game.resources['permanent_skills']['crack'] - pitch_requirements['crack'];
						const slab = game.resources['skills']['slab'] + game.resources['permanent_skills']['crack'] - pitch_requirements['slab'];

						if ([face, crack, slab].some(num => num < 0)) {
							requirements_met--;
						}
					}
				}

				// Bionic Woman
				if (game.character_id === '11') {

					const face = game.resources['skills']['face'] + game.resources['permanent_skills']['face'] - pitch_requirements['face'];
					const crack = game.resources['skills']['crack'] + game.resources['permanent_skills']['crack'] - pitch_requirements['crack'];
					const slab = game.resources['skills']['slab'] + game.resources['permanent_skills']['crack'] - pitch_requirements['slab'];
					const total = face + crack + slab - pitch_requirements['any_skill'];

					if (total >= 0 && [face, crack, slab].some(num => num < 0)) {
						requirements_met--;
					}
				}

				// Buff Boulderer
				if (game.character_id === '12') {

					const value = game.gamedatas.pitches[pitch_num]['value'];
					if (value === 4) { requirements_met--; }
					else if (value === 5) { requirements_met -= 2; }
				}

				// If the pitch has been previously climbed by other players
				let already_climbed = 0;
				let selected_pitch = dojo.query('.selected_pitch')[0].nextElementSibling;
				let selected_hex = selected_pitch.id.slice(-2).replace(/^\D+/g, '');
				for (const [player, pitch_list] of Object.entries(game.gamedatas.pitch_tracker)) {
					if (player != game.bga.players.getCurrentPlayerId() && pitch_list.includes(`${selected_hex}`)) {
						already_climbed++;
					}
				}
				requirements_met -= already_climbed;

				if (requirements_met <= 0) { requirements_met = true; }
				else if (requirements_met > 1) { requirements_met = false; }
				if (game.character_id === '8' && requirements_met === true) { requirements_met = 1; } // Phil

				return requirements_met;
			},

			checkConfirmButton: function(selected_resources, pitch_requirements) {

				const confirm_button = $('confirm_requirements_button') ? $('confirm_requirements_button') : $('risk_it_button');

                if ($('confirm_requirements_button')) {

                    let fulfilled = Object.keys(pitch_requirements).every(key => pitch_requirements[key] === selected_resources[key]);
                    if (!fulfilled || game.unnecessary_requirements) { confirm_button.classList.add('disabled'); }
					else if (fulfilled) { confirm_button.classList.remove('disabled'); }
                }
                if ($('risk_it_button')) {

                    const resources_copy = JSON.parse(JSON.stringify(selected_resources));
                    let fulfilled = true;
                    let minus_1 = false;
                    for (const [type, val] of Object.entries(pitch_requirements)) {

                        for (let i=1; i<=val; i++) {

                            if (resources_copy[type] > 0) { resources_copy[type]--; }
                            else if (resources_copy[type] === 0 && minus_1 === false) { minus_1 = true; }
                            else if (resources_copy[type] === 0 && minus_1 === true) { fulfilled = false; }
                        }
                    }

                    if (!fulfilled || game.unnecessary_requirements) { confirm_button.classList.add('disabled'); }
					else if (fulfilled) { confirm_button.classList.remove('disabled'); }
                }
			},

			enableRequirementButtons: function(elements, action) {

				elements.forEach(icon => {

					const type = icon.classList[1].slice(0, -5);
                        switch (type) {
                            case 'face': case 'crack': case 'slab': case 'any_skill':
                                icon.style.borderRadius = '50%';
                            case 'water': case 'psych':
                                icon.classList.add('selectable', 'cursor');
								if (action === 'addRequirementBorder') { icon.onclick = (evt) => { this.addRequirementBorder(evt); } }
								else if (action === 'onSelectConversion') { icon.onclick = (evt) => { game.onSelectConversion(evt); } }
                                break;
                            case 'gear':
                                const gear_token_border = document.createElement('div');
                                gear_token_border.classList.add('gear_token_border');
                                icon.append(gear_token_border);
                                icon.classList.add('cursor');
                                if (action === 'addRequirementBorder') { icon.onclick = (evt) => { this.addRequirementBorder(evt); } }
								else if (action === 'onSelectConversion') { icon.onclick = (evt) => { game.onSelectConversion(evt); } }
                                break;
                        }
				});
			},

			deckReshuffle: async function() {
				return new Promise(async (resolve) => {

					this.updateTitlebar(_('Shuffling the Asset Deck'));
					
					const deck = $('asset_deck');
					const discard = $('asset_discard');
					const discard_top = discard.firstElementChild;

					if (this.shouldAnimate()) {

						const discard_top_id = discard_top.id.slice(-3).replace(/^\D+/g, '');
						const discard_top_type_arg = game.gamedatas.asset_identifier[discard_top_id];
						const discard_top_asset = game.gamedatas.asset_cards[discard_top_type_arg];

						discard_top.remove();
						const flip_card = dojo.place(game.bga.gameui.format_block('jstpl_flip_card', {
							card_id : discard_top_id,
							extra_classes : '',
							back_type : 'asset asset_back_for_flip',
							front_type : 'asset',
							cX : discard_top_asset.x_y[0],
							cY : discard_top_asset.x_y[1],
						}), discard);
						flip_card.firstElementChild.style.transform = 'rotateY(180deg)';

						await this.animationPromise(flip_card.firstElementChild, 'unflip_transform', 'anim', null, false, true);
						flip_card.remove();

						for (let i=1; i<=7; i++) {

							const card_back_block = game.bga.gameui.format_block('jstpl_asset_card', {
								CARD_ID : `temp_${i}`,
								EXTRA_CLASSES : 'shuffle_back',
								acX : 0,
								acY : 0,
							});

							const card_back = dojo.place(card_back_block, discard);
							card_back.style.visibility = 'visible';
							card_back.style.position = 'absolute';
						}

						const shuffle_backs = dojo.query('.shuffle_back');
						let a_pair = Math.random() < 0.5;
						let b_pair = Math.random() < 0.5;
						let c_pair = Math.random() < 0.5;
						if (!a_pair && !b_pair && !c_pair) {
							const num = Math.floor(Math.random() * 3)
							switch (num) {
								case 0: a_pair = true; break;
								case 1: b_pair = true; break;
								case 2: c_pair = true; break;
							}
						}

						discard.style.zIndex = '7';
						for (let i=0; i<=shuffle_backs.length-1; i++) {

							const card_back = shuffle_backs[i];
							const card_rect = card_back.getBoundingClientRect();
							let yTarget = card_rect.width / 2 + card_rect.width / 2 * Math.random();
							if (i === 5 || i === 6) {
								yTarget = card_rect.width * 0.8;
							}
							if ([0, 2, 4, 6].includes(i)) { yTarget *= -1; }

							card_back.style.zIndex = `${i+1}`;
							card_back.style.setProperty('--yTarget', `${-yTarget}px`);
							card_back.style.setProperty('--z', `${i+1}`)

							switch (true) {

								case i === 1 && a_pair: card_back.style.setProperty('--z', 2); break;
								case i === 2 && a_pair: card_back.style.setProperty('--z', 1); break;
								case i === 3 && b_pair: card_back.style.setProperty('--z', 4); break;
								case i === 4 && b_pair: card_back.style.setProperty('--z', 3); break;
								case i === 5: 			card_back.style.setProperty('--z', 6); break;
								case i === 6: 			card_back.style.setProperty('--z', 5); break;
							}

							if ([0, 2, 4, 6].includes(i)) { this.animationPromise(card_back, 'deck_reshuffle_L', 'anim', null, false, true); }
							else { this.animationPromise(card_back, 'deck_reshuffle_R', 'anim', null, false, true); }
							
							await (async function() { return new Promise(resolve => setTimeout(resolve, 30)) })();

							if (i === 6) {
								await (async function() { return new Promise(resolve => setTimeout(resolve, 1000)) })();
								discard.innerHTML = '';
								deck.style.zIndex = '1070';
								const card_back = dojo.place(game.bga.gameui.format_block('jstpl_asset_card', {
									CARD_ID : `temp_back`,
									EXTRA_CLASSES : '',
									acX : 0,
									acY : 0,
								}), discard);
								const args = [card_back, deck, 2];
								await this.animationPromise(card_back, 'asset_discard_to_deck', 'anim', this.moveToNewParent(), false, true, ...args);
								await (async function() { return new Promise(resolve => setTimeout(resolve, 500)) })();
								discard.style.zIndex = '';
								deck.style.zIndex = '';
								resolve();
							}
						}
					}

					else { // shouldn't animate
						discard.innerHTML = '';
						resolve();
					}
				});
			},

			sbReshuffle: async function() {
				return new Promise(async (resolve) => {

					const sb_discard = $('summit_discard');
					const sb_pile = $('summit_pile');

					if (this.shouldAnimate()) {
						this.updateTitlebar(_('Refilling the Summit Beta Pile'));
						sb_discard.style.zIndex = '210';
						sb_pile.style.zIndex = '210';

						const discard_top = sb_discard.firstElementChild;
						const discard_id = discard_top.id.slice(-3).replace(/^\D+/g, '');
						const discard_type_arg = game.gamedatas.token_identifier[discard_id];
						const discard_info = game.gamedatas.summit_beta_tokens[discard_type_arg];
						discard_top.remove();
						const discard_flip = dojo.place(game.bga.gameui.format_block('jstpl_flip_card', {
							card_id : discard_id,
							extra_classes : '',
							back_type : 'summit_beta summit_back_for_flip',
							front_type : 'summit_beta',
							cX : discard_info.x_y[0],
							cY : discard_info.x_y[1],
						}), sb_discard);
						discard_flip.firstElementChild.style.transform = 'rotateY(180deg)';
						await this.animationPromise(discard_flip.firstElementChild, 'flip_summit_beta_face_down', 'anim', null, true, false);
						discard_flip.remove();

						for (let i=1; i<=5; i++) {
							let temp_back = dojo.place(game.bga.gameui.format_block('jstpl_summit_beta', {
								TOKEN_ID : `temp_${i}`,
								sbX : 0,
								sbY : 0,
							}), sb_discard);
							temp_back.classList.add('shuffle_back');
							temp_back.firstElementChild.remove();
						}

						const shuffle_backs = dojo.query('.shuffle_back');
						let a_pair = Math.random() < 0.5;
						let b_pair = Math.random() < 0.5;
						if (!a_pair && !b_pair) {
							const num = Math.floor(Math.random() * 2);
							switch (num) {
								case 0: a_pair = true; break;
								case 1: b_pair = true; break;
							}
						}
						for (let i=0; i<=shuffle_backs.length-1; i++) {

							const token_back = shuffle_backs[i];
							const token_rect = token_back.getBoundingClientRect();
							let xTarget = token_rect.width / 2 + token_rect.width / 2 * Math.random();
							if (i === 3 || i === 4) {
								xTarget = token_rect.width * 0.8;
							}
							if ([0, 2, 4].includes(i)) { xTarget *= -1; }

							token_back.style.zIndex = `${i+1}`;
							token_back.style.setProperty('--xTarget', `${xTarget}px`);
							token_back.style.setProperty('--z', `${i+1}`);

							switch (true) {
								case i === 1 && a_pair: token_back.style.setProperty('--z', 2); break;
								case i === 2 && a_pair: token_back.style.setProperty('--z', 1); break;
								case i === 3 && b_pair: token_back.style.setProperty('--z', 4); break;
								case i === 4 && b_pair: token_back.style.setProperty('--z', 3); break;
							}

							if ([0, 2, 4].includes(i)) { this.animationPromise(token_back, 'sb_reshuffle_L', 'anim', null, false, true); }
							else { this.animationPromise(token_back, 'sb_reshuffle_R', 'anim', null, false, true); }

							await (async function() { return new Promise(resolve => setTimeout(resolve, 30)) })();

							if (i===4) {
								await (async function() { return new Promise(resolve => setTimeout(resolve, 1000)) })();
								const last_back = shuffle_backs.pop();
								shuffle_backs.forEach(ele => { ele.remove(); });
								let args = [last_back, sb_pile];
								await this.animationPromise(last_back, 'sb_discard_to_pile', 'anim', this.moveToNewParent(), true, false, ...args);
								sb_pile.style.visibility = '';
								sb_pile.style.zIndex = '';
								sb_discard.style.zIndex = '';
								resolve();
							}
						}
					}
					else { // shouldn't animate
						sb_discard.firstElementChild.remove();
						sb_pile.style.visibility = '';
						resolve();
					}
				});
			},

			updatePanelAfterDiscard: function(player_id, opponent, player_resources, opponent_resources, player_hand_count, opponent_hand_count, all_card_ids) {

				if (player_id == game.bga.players.getCurrentPlayerId()) { this.updatePlayerResources(player_id, player_resources); }
				this.handCount(player_id, player_hand_count);
				if (opponent == game.bga.players.getCurrentPlayerId()) {
					this.updatePlayerResources(opponent, opponent_resources);
					for (let id of all_card_ids) {
						const type_arg = game.gamedatas.asset_identifier[id];
						game.gamedatas.hand_assets[id] = type_arg;
					}
				}
				if (opponent) { this.handCount(opponent, opponent_hand_count); }	
			},

			decrementTuckedNums: function(player_id, types) {

				const player = game.gamedatas.players[player_id];
				const character_id = player.character;
				const character = game.gamedatas.characters[character_id];

				for (const type of types) {

					const tucked_num = $(`${character.name}_${type}_counter`).children[1];
					tucked_num.innerHTML = String(Number(tucked_num.innerHTML) -1);
				}
			},

			assetDisplayToHandCalc: function(asset, slot) {
				const asset_deck_draw = $('asset_deck_draw');
				let hide_display = false;
				if (asset_deck_draw.style.display !== 'flex') {
					asset_deck_draw.style.display = 'flex';
					hide_display = true;
				}
				const asset_origin = asset.parentElement;
				const display_origin = $('deck_draw_1');
				display_origin.append(asset);
				const display_origin_box = asset.getBoundingClientRect();
				slot.append(asset);
				const slot_box = asset.getBoundingClientRect();
				asset_origin.append(asset);
				asset.style.setProperty('--ow2h', `${display_origin_box.width}px`); // origin width to hand
				asset.style.setProperty('--oh2h', `${display_origin_box.height}px`);
				asset.style.setProperty('--dw2h', `${slot_box.width}px`);
				asset.style.setProperty('--dh2h', `${slot_box.height}px`);
				if (hide_display) { asset_deck_draw.style.display = ''; }
			},

			getPeeOffTheLedgeHexes: function() {

				const player_id = game.bga.gameui.getActivePlayerId();
				const player_pitches = game.gamedatas.pitch_tracker[player_id];
				const current_hex = Number(player_pitches[player_pitches.length-1]);
				const board = game.board;
				const board_hexes = board === 'desert' ?
					[ // desert board
						[1, 2, 3, 4, 5, 6, 7, 8],
						[9, 10, 11, 12, 13, 14, 15],
						[16, 17, 18, 19, 20, 21],
						[22, 23, 24, 25, 26],
						[27, 28, 29, 30],
					] :
					[ // forest board
						[1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
						[11, 12, 13, 14, 15, 16, 17, 18, 19],
						[20, 21, 22, 23, 24, 25, 26, 27],
						[28, 29, 30, 31, 32, 33, 34],
						[35, 36, 37, 38, 39, 40],
				];
				let available_hexes = [];

				let row_idx, hex_idx;
				for (let r_idx=0; r_idx < board_hexes.length; r_idx++) {
					const h_idx = board_hexes[r_idx].indexOf(current_hex);
					if (h_idx !== -1) {
						row_idx = r_idx;
						hex_idx = h_idx;
					}
				}

				if (board === 'desert' && [31, 32].includes(current_hex)) {
					for (let row of board_hexes) { available_hexes.push(...row); }
				} else if (board === 'forest' && [41, 42, 43].includes(current_hex)) {
					for (let row of board_hexes) { available_hexes.push(...row); }
				} else {
					if (hex_idx > 0) { available_hexes.push(board_hexes[row_idx][hex_idx-1]); } // left hex
					if (hex_idx < board_hexes[row_idx].length-1) { available_hexes.push(board_hexes[row_idx][hex_idx+1]); } // right hex
					for (let i=0; i < row_idx; i++) { available_hexes.push(...board_hexes[i]); }
				}
				return available_hexes;
			},

			fitStringToCell(text, cell, targetPercentage = 0.95) {

				const cellWidth = cell.offsetWidth;
				const cellHeight = cell.offsetHeight;
				const padding = parseFloat(window.getComputedStyle(cell).paddingLeft) + parseFloat(window.getComputedStyle(cell).paddingRight);
				const paddingHeight = parseFloat(window.getComputedStyle(cell).paddingTop) + parseFloat(window.getComputedStyle(cell).paddingBottom);
			  
				const tempSpan = document.createElement('span');
				tempSpan.style.visibility = 'hidden';
				tempSpan.style.whiteSpace = 'nowrap';
				tempSpan.textContent = text;
				cell.appendChild(tempSpan);
			  
				let fontSize = parseFloat(window.getComputedStyle(cell).fontSize);
				const originalFontSize = fontSize;
			  
				while (tempSpan.offsetWidth > (cellWidth - padding) * targetPercentage || tempSpan.offsetHeight > (cellHeight - paddingHeight) * targetPercentage) {
					fontSize -= 1;
					tempSpan.style.fontSize = fontSize + 'px';
					if (fontSize < 1) {
						tempSpan.style.fontSize = originalFontSize;
						break;
					}
				}
			  
				cell.style.fontSize = tempSpan.style.fontSize;
				cell.textContent = text;
			},

			notAZombie(player_id) {
				const zombie_players = game.gamedatas.zombie_players;
				return !zombie_players.includes(player_id);
			},
		});
	});