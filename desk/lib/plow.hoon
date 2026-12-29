/-  *terraquest, pond, mist
/+  *terraquest, *effects, vita-client
|%
:: +$  [=bowl:gall =rock:pond top=?]
++  filter-mist-foam
  |=  [=bowl:gall =rock:mist =foam:mist]
  ^-  ?  :: yes means foam is ok
  ?!
  ?&  ?=(^ src.foam)  ?=(^ id.foam)
      =(`(need id.foam) (~(get by stir-ids.rock) (need src.foam)))
  ==
++  filter-pond-foam
  |=  [=bowl:gall =rock:pond =foam:pond]
  ^-  ?  :: yes means foam is ok
  ?!
  ?&  ?=(^ src.foam)  ?=(^ id.foam)
      =(`(need id.foam) (~(get by stir-ids.rock) (need src.foam)))
  ==
++  filter-mist-goal
  |=  [[=bowl:gall =rock:mist top=?] [pre-roars=roars:mist closet=skye] =goal:mist]
  =*  roar  roar:mist
  =*  roars  roars:mist
  ^-  [[roars skye] grits:mist goals:mist]
  =-  [[(weld pre-roars roars) closet] (turn grits (lead *cur-grit-v:mist)) goals]
  ^-  [=roars grits=cur-grits:mist =goals:mist]
  :: ~&  "filtering mist goal {<?@(goal goal -.goal)>}, top: {<top>}"
  ?+  -.goal  `~[goal]~
    %set-ctid
      ?:  =(ctid.rock terraquest-id.goal)  ``~
      :-  ?~  ctid.rock  ~
          [%terraquest-exit u.ctid.rock]~
      ~[goal]~
    %add-thing-from-closet
      =/  form  (~(get by closet) form-id.goal)
      ?~  form  ``~
      :-  roars=~
      :-  grits=~
      :_  ~
      :-  %add-thing
      ^-  thing
      :-  [form-id.goal 0 *husk-bits]
      u.form
    %update-things-from-closet
      :: look through things, update forms that are out of date and delete things that have no reference form in the closet anymore
      :-  ~
      :_  ~
      =/  things  things.avatar.rock
      =|  i=@ud
      =|  grits=cur-grits:mist
      |-
      ^-  cur-grits:mist
      ?~  things  grits
      =*  ting  i.things
      %=  $
        i       +(i)
        things  t.things
          grits
        ?:  !(~(has by closet) form-id.ting)
          [[%del-thing i] grits]
        =/  new-form  (~(got by closet) form-id.ting)
        ?:  =(new-form form.ting)
          grits
        :_  grits
        :+  %set-thing  i
        ting(form new-form)
      ==
    %port-offered
      :-  ~
      ?.  ?@  via.goal
            =(src.bowl ship.for.goal)
          =(src.bowl ship.of.u.via.goal)
        `~
      ?.  =(`for.goal ttid.rock)
        ~[goal]~
      `[%export-self +.goal]~
    %accept-port-offer
      :-  ~
      ?~  port-offer.rock  ~[goal]~
      ?.  =(for.goal for.u.port-offer.rock)
        ~[goal]~
      `[%export-self u.port-offer.rock]~
    %reject-port-offer
      :-  ?~  off=port-offer.rock  ~
          ?@  via.u.off  ~
          [%port-offer-reject of.u.via.u.off from.u.via.u.off]~
      ~[goal]~
    %export-self
      :-  [%port-offer-accept +.goal]~
      `[[%clear-port-offer ~] [%set-ctid `for.goal] ~]
    %port-accepted
      :_  `~
      ?.  =(ship.for.goal src.bowl)  ~
      ?.  =(`for.goal ctid.rock)  ~
      [%terraquest-join for.goal]~
    ?(%port-rejected %kicked)
      ?.  =(ship.for.goal src.bowl)  ``~
      ?.  =(`for.goal ctid.rock)  ``~
      :-  ?:  ?=(%port-rejected -.goal)
            [%terraquest-gone for.goal]~
          [%kicked for.goal]~
      :-  ~
      [%set-ctid ~]~
  ==
++  filter-pond-goal
  |=  [[=bowl:gall =rock:pond top=?] pre-roars=roars:pond =goal:pond]
  =*  roar  roar:pond
  =*  roars  roars:pond
  ^-  [roars grits:pond goals:pond]
  :: :-  ~
  =+  (filter-pond-goal-inner [bowl rock top] goal)
  :+  (weld pre-roars roars)
    (turn grits (lead *cur-grit-v:pond))
  goals
++  filter-pond-goal-inner
  |=  [[=bowl:gall =rock:pond top=?] =goal:pond]
  =*  roar  roar:pond
  =*  roars  roars:pond
  =/  ret  ,[=roars grits=cur-grits:pond =goals:pond]
  ^-  ret
  :: ~&  "filtering pond goal {<?@(goal goal -.goal)>}, top: {<top>}"
  :: ~&  "filtering pond goal {<-.goal>}, top: {<top>}"
  :: ~&  "filtering pond goal {<goal>}, top: {<top>}"
  =/  uterraquest  terraquest.rock
  ?~  uterraquest
    ?+  goal  ``~
      [%set-terraquest *]
        ?.  =(our.bowl src.bowl)
          ``~
        `~[goal]~
    ==
  =*  terraquest  u.uterraquest
  =/  perm  (required-perm:pond -.goal)
  ?:  &(top !(has-perm terraquest our.bowl src.bowl perm))
    ``~
  =/  src-is-admin  (has-perm terraquest our.bowl src.bowl %admin)
  ?+  -.goal  `~[goal]~
    %atomic
    :: todo: fix this so that it actually does things in order
    :: and can handle serial OR simultaneous
    :: instead of badly handling simultaneous
      =;  res
        ?~  res  ``~
        :+  roars.u.res
          grits.u.res
        :: ?~  depth.goal
        :: goals.u.res
        :: [%atomic (dec depth.goal) goals.u.res]~
        ?~  goals.u.res  ~
        [%atomic goals.u.res]~
      %+  roll  goals.goal
      |=  [sub-goal=goal:pond res=$~(`*ret (unit ret))]
      ?~  res  ~
      =+  (filter-pond-goal-inner [bowl rock top] sub-goal)
      ?:  =(``~ [roars grits goals])
        :: throw out everything if anything fails
        ~
      :-  ~
      :+  (weld roars.u.res roars)
        (weld grits.u.res grits)
      (weld goals.u.res goals)
    %grit  `~[grit.goal]~
    %add-shade
      :-  ~
      =/  form-type  (get-form-type terraquest form-id.goal)
      ?~  form-type  `~
      ?.  ?=(space-form-type u.form-type)  `~
      =/  pos  (clamp-pos pos.goal offset.plot.terraquest size.plot.terraquest)
      :-  [goal(pos pos)]~
      =/  gate-goals=goals:pond
        ?.  is-gate.goal  ~
        [%set-gate `stuff-counter.plot.terraquest]~
      =/  tile-goals=goals:pond
        ?.  ?=(%tile u.form-type)  ~
        =/  space  (get-space spaces.plot.terraquest pos)
        ?~  tile.space  ~
        [%del-shade u.tile.space]~
      (weld gate-goals tile-goals)
    %del-shade
      :-  ~
      :-  [goal]~
      ?.  =(`shade-id.goal gate.deed.terraquest)
        ~
      [%set-gate ~]~
    %move-shade
      =/  shade  (~(gut by cave.plot.terraquest) shade-id.goal ~)
      ?~  shade  ``~
      =/  form-type  (get-form-type terraquest form-id.shade)
      ?~  form-type  ``~
      ?.  ?=(space-form-type u.form-type)  ``~
      =/  pos  (clamp-pos pos.goal offset.plot.terraquest size.plot.terraquest)
      ?:  =(pos pos.shade)  ``~
      ?:  &(collide.goal (get-collidable-for-shade terraquest pos))
        =/  bump-goals=goals:pond
          (pull-trigger-at-pos terraquest src.bowl bump+~ pos `shade-id.goal)
        ``bump-goals
      =/  grits=cur-grits:pond  [goal(pos pos)]~
      =/  =goals:pond
        ?.  ?=(%tile u.form-type)  ~
        =/  space  (get-space spaces.plot.terraquest pos)
        ?~  tile.space  ~
        [%del-shade u.tile.space]~
      =/  =trigger
        [%move pos.shade pos collide.goal smooth.goal]
      =/  leave-goals
        (pull-trigger-at-pos terraquest src.bowl trigger pos.shade `shade-id.goal)
      =/  step-goals
        (pull-trigger-at-pos terraquest src.bowl trigger pos `shade-id.goal)
      :+  ~  grits
      :(weld goals leave-goals step-goals)
    %set-default-perm
      :+  ~  ~[goal]
      ?.  ?=(%n perm.goal)  ~
      %+  murn  ~(tap in ~(key by players.ephemera.terraquest))
      |=  =ship
      ?:  (~(has by except.perms.deed.terraquest) ship)
        ~
      ?:  =(our.bowl ship)  ~
      `[%del-player ship]
    %set-player-perm
      :+  ~  ~[goal]
      ?.  ?=(%n perm.goal)  ~
      ?:  =(our.bowl ship.goal)  ~
      [%del-player ship.goal]~
    %del-player-perm
      :+  ~  ~[goal]
      ?.  ?=(%n default.perms.deed.terraquest)  ~
      ?:  =(our.bowl ship.goal)  ~
      [%del-player ship.goal]~
    %set-lunk
      ?:  =(lunk.goal lunk.deed.terraquest)  ``~
      :+  ~  [goal]~
      %-  murn  :_  same
      ^-  (list (unit cur-grit:pond))
      :~  ?~  gate.deed.terraquest  ~
          `[%set-shade-var u.gate.deed.terraquest ?~(lunk.goal 0 1)]
          ::
          ?~  gate.deed.terraquest  ~
          ?^  lunk.goal  ~
          `[%set-shade-effect u.gate.deed.terraquest trigger+move+onto+~ ~]
          ::
          ?~  lunk.deed.terraquest  ~
          ?~  +.goal  ~  :: don't del in this case to avoid infinite loop
          `[%del-portal u.lunk.deed.terraquest loud=%.y]
      ==
    ::
    %create-bridge
      :: $:  %create-bridge
      ::     shade=?(shade-id add-shade-spec) 
      ::     trigger=root-condition
      ::     portal=?(portal-id terraquest-id)
      :: ==
      =/  is-approved-dink
        ?^  portal.goal  %.n
        ?.  (portal-is-dink terraquest portal.goal)  %.n
        =/  portal  (~(gut by portals.deed.terraquest) portal.goal ~)
        ?~  portal  %.n
        ?~  at.portal  %.n
        ?:  pending.portal  %.n
        =(src.bowl ship.for.portal)
      ?:  &(top !is-approved-dink !src-is-admin)
        ``~
      =/  shade-id
        ?@  shade.goal  shade.goal
        stuff-counter.plot.terraquest
      =/  portal-id
        ?@  portal.goal  portal.goal
        ?^  shade.goal  +(shade-id)
        stuff-counter.plot.terraquest
      =/  portal-valid
        ?^  portal.goal  %.y
        =/  portal  (~(gut by portals.deed.terraquest) portal.goal ~)
        ?=(^ portal)
      =/  shade-valid
        ?^  shade.goal  %.y
        =/  shade  (~(gut by cave.plot.terraquest) shade.goal ~)
        ?=(^ shade)
      =/  shade-is-gate
        ?@  shade.goal  =(gate.deed.terraquest `shade.goal)
        is-gate.shade.goal
      ?.  &(portal-valid shade-valid)  ``~
      =/  =goals:pond
        %-  murn  :_  same
        ^-  (list (unit cur-grit:pond))
        :~  ?@(shade.goal ~ `[%add-shade shade.goal])
            ?@(portal.goal ~ `[%add-portal portal.goal ~])
            `[%set-shade-effect shade-id trigger.goal `port+portal-id]
            `[%set-portal-outlet portal-id `shade-id]
            ?.(shade-is-gate ~ `[%set-shade-var shade-id 1])
        ==
      ``goals
    ::
    %add-portal
      =/  is-link  !=((is-host our.bowl) (is-host ship.for.goal))
      =/  is-dink  &(is-link (gth ship.for.goal our.bowl))
      =/  portal-id  stuff-counter.plot.terraquest
      :-  ?^  at.goal  ~
          [%portal-request portal-id for.goal]~
      :-  [goal]~
      ?.  is-link  ~
      ?:  is-dink
        :-  [%add-dink portal-id]
        ?.  |(autoconfirm-dinks.deed.terraquest =(our.bowl ~pandux))
          ~
        [%confirm-portal portal-id]~
      [%set-lunk `portal-id]~
    ::
    %del-portal
      =/  portal  (~(gut by portals.deed.terraquest) portal-id.goal ~)
      ?~  portal  ``~
      :-  ?.  loud.goal  ~
          ?~  at.portal
            [%portal-retract portal-id.goal for.portal]~
          [%portal-discard for.portal u.at.portal]~
      :-  [goal]~
      ^-  goals:pond
      :-  [%del-port-recs portal-id.goal]
      =/  is-link  !=((is-host our.bowl) (is-host ship.for.portal))
      =/  is-dink  &(is-link (gth ship.for.portal our.bowl))
      ?.  is-link  ~
      ?:  is-dink
        [%del-dink portal-id.goal]~
      ?.  (portal-is-lunk terraquest portal-id.goal)
        ~
      [%set-lunk ~]~
    %set-portal-outlet
      =/  portal  (~(gut by portals.deed.terraquest) portal-id.goal ~)
      ?~  portal  ``~
      :+  ~  [goal]~
      ?~  at.portal  ~
      ?.  pending.portal  ~
      [%confirm-portal portal-id.goal]~
    %confirm-portal
      =/  portal  (~(gut by portals.deed.terraquest) portal-id.goal ~)
      ?~  portal  ``~
      ?~  at.portal  ``~
      :-  [%portal-confirm from=portal-id.goal for.portal u.at.portal]~
      ~[goal]~
    %revive-portal
      =/  portal  (~(gut by portals.deed.terraquest) portal-id.goal ~)
      ?~  portal  ``~
      ?^  at.portal  ``~
      :-  [%portal-request portal-id.goal for.portal]~
      ~[goal]~
    ::
    %portal-requested
      ?.  =(src.bowl ship.for.goal)  ``~
      =/  is-link  !=((is-host our.bowl) (is-host src.bowl))
      =/  is-dink  &(is-link (gth src.bowl our.bowl))
      ?:  &(is-link !is-dink)
        :: allow dinks but not lunks
        :: todo allow lunk requests but don't override current lunk
        :_  `~
        [%portal-discard for.goal at.goal]~
      :-  [%portal-hark %requested stuff-counter.plot.terraquest for.goal]~
      :-  ~
      [%add-portal for.goal `at.goal]~
    ::
    %portal-retracted
      ?.  =(src.bowl ship.for.goal)  ``~
      =/  portals  ~(tap by portals.deed.terraquest)
      =/  portal-id
        |-  ^-  (unit portal-id)
        ?~  portals  ~
        =/  portal  q.i.portals
        ?:  &(=(for.goal for.portal) =(`at.goal at.portal))
          `p.i.portals
        $(portals t.portals)
      :: ~&  "we got this portal id based on our search: {<portal-id>}"
      ?~  portal-id  ``~
      :-  [%portal-hark %retracted u.portal-id for.goal]~
      `[%del-portal u.portal-id loud=%.n]~
    ::
    %portal-confirmed
      =/  portal  (~(gut by portals.deed.terraquest) from.goal ~)
      ?~  portal  ``~
      ?.  =(src.bowl ship.for.portal)  ``~
      :: portal must be an outgoing request
      ?^  at.portal  ``~  :: don't let them confirm a portal they requested!
      :-  [%portal-hark %confirmed from.goal for.portal]~
      ~[goal]~
    ::
    %portal-discarded
      =/  portal  (~(gut by portals.deed.terraquest) from.goal ~)
      ?~  portal  ``~
      ?.  =(src.bowl ship.for.portal)  ``~
      =/  is-link  !=((is-host our.bowl) (is-host src.bowl))
      =/  is-dink  &(is-link (gth src.bowl our.bowl))
      :-  [%portal-hark ?~(at.portal %rejected %discarded) from.goal for.portal]~
      ?:  is-dink
        `[%del-portal from.goal loud=%.n]~
      ~[goal]~
      ::
    %move-to-entry
      ``[%move src.bowl (get-entry-pos terraquest) %.n %.n]~
    %send-chat
      ?.  =(src.bowl from.goal)  ``~
      ``[%chat from.goal now.bowl text.goal]~
    %move
      ?:  &(top !=(src.bowl ship.goal))  ``~
      ?:  &(top !src-is-admin |(!collide.goal !smooth.goal))  ``~
      =*  players  players.ephemera.terraquest
      =/  player  (~(get by players) ship.goal)
      ?~  player  ``~
      =/  pos  (clamp-pos pos.goal offset.plot.terraquest size.plot.terraquest)
      ?:  =(pos pos.u.player)  ``~
      ?:  &(collide.goal (get-collidable terraquest pos))
        =/  bump-goals  (pull-trigger-at-pos terraquest ship.goal bump+~ pos ~)
        ``bump-goals
      =/  =trigger  [%move pos.u.player pos collide.goal smooth.goal]
      =/  leave-goals  (pull-trigger-at-pos terraquest ship.goal trigger pos.u.player ~)
      =/  step-goals  (pull-trigger-at-pos terraquest ship.goal trigger pos ~)
      :-  ~
      :-  [goal(pos pos)]~
      (weld leave-goals step-goals)
    %ping-player
      ?.  =(src.bowl by.goal)  ``~
      `~[goal]~
    ::
    %port-offer-accepted
      ?.  =(src.bowl ship.goal)  ``~
      =/  offer  (~(get by port-offers.deed.terraquest) ship.goal)
      ?~  offer  ``~
      ?~  u.offer  ``~
      =/  portal  (~(gut by portals.deed.terraquest) u.u.offer ~)
      ?:  |(?=(~ portal) ?=(~ at.portal))
        ``[%del-port-offer ship.goal]~
      :: ?~  at.portal  ``~
      :-  [%port ship.goal for.portal u.at.portal]~
      :-  ~
      :~  [%nil-port-offer ship.goal]
          [%del-player ship.goal]
      ==
    %port-offer-rejected
      ?.  =(src.bowl ship.goal)  ``~
      =/  offer  (~(get by port-offers.deed.terraquest) ship.goal)
      ?~  offer  ``~
      ?~  u.offer  ``~
      ?.  =(u.u.offer from.goal)  ``~
      ``[%del-port-offer ship.goal]~
    ::
    %import-player
      :-  ~
      :-  ~
      =/  pos=(unit svec2)
        ?@  from.goal  `(get-entry-pos terraquest)
        (get-portal-outlet-pos terraquest u.from.goal)
      ?~  pos  ~
      =|  =player
      =.  wake.player  `now.bowl
      =.  pos.player  u.pos
      =.  avatar.player  avatar.goal
      %-  murn  :_  same
      ^-  (list (unit goal:pond))
      :~  `[%add-player ship.goal player]
        ::
          ?@  from.goal  ~
          ?.  (~(has ju port-recs.deed.terraquest) u.from.goal ship.goal)
            ~
          `[%del-port-rec u.from.goal ship.goal]
        ::
          ?.  (~(has by port-reqs.deed.terraquest) ship.goal)
            ~
          `[%del-port-req ship.goal]
      ==
    %add-port-offer
      =/  portal  (~(gut by portals.deed.terraquest) from.goal ~)
      ?~  portal  ``~
      ?~  at.portal  ``~
      :-  [%port-offer ship.goal from.goal for.portal u.at.portal]~
      ~[goal]~
    %add-port-req
      =/  rgg
        ?.  =(ship.goal src.bowl)  ``~
        :: ~&  [our.bowl src.bowl %in (has-perm terraquest our.bowl src.bowl %in)]
        ?.  (has-perm terraquest our.bowl src.bowl %in)  ``~
        ?@  from.goal
          ?:  src-is-admin
            ``[%import-player +.goal]~
          ?:  ?=([~ ~] (~(get by port-offers.deed.terraquest) ship.goal))
            :: allow people to retrace their steps if a port goes bad
            ``[%import-player +.goal]~
          =/  invite  (~(gut by invites.deed.terraquest) `@t`from.goal ~)
          ?~  invite  ``~
          ?:  (gth now.bowl till.invite)  ``~
          ``[%import-player +.goal]~
        ?.  (~(has by portals.deed.terraquest) u.from.goal)  ``~
        ?:  (~(has ju port-recs.deed.terraquest) u.from.goal ship.goal)
          ``[%import-player +.goal]~
        `~[goal]~
      ?.  =(rgg ``~)  rgg
      :_  `~
      [%port-reject ship.goal]~
    %add-port-rec
      =/  portal  (~(gut by portals.deed.terraquest) from.goal ~)
      ?~  portal  ``~
      ?.  =(ship.for.portal src.bowl)  ``~
      =/  req  (~(gut by port-reqs.deed.terraquest) ship.goal ~)
      ?~  req  `~[goal]~
      ?.  =(portal-id.req from.goal)
        `~[goal]~
      ``[%import-player ship.goal `from.goal avatar.req]~
    %add-player
      :-  [%player-add ship.goal]~
      ~[goal]~
    %del-player
      ?.  |(src-is-admin =(ship.goal src.bowl))  ``~
      :-  [%player-del ship.goal]~
      :-  [goal]~
      ?:  ?=([~ ~] (~(get by port-offers.deed.terraquest) ship.goal))
        ~
      [%del-port-offer ship.goal]~
    %call
      :_  `~
      [%host-call (~(put in ships.goal) src.bowl) ~]~
    ?(%click %interact)
      =/  trigger  ?:(?=(%click -.goal) -.goal^~ -.goal^~)
      :: ~&  (~(get by players.ephemera.terraquest) ~nec)
      :: ~&  (~(get by cave.plot.terraquest) shade-id.goal)
      ``(pull-trigger-on-shade terraquest src.bowl trigger shade-id.goal ~)
    %tell
      =/  trigger  [%tell msg.goal]
      ``(pull-trigger-on-shade terraquest src.bowl trigger shade-id.goal ~)
    %pull-trigger
      ``(pull-trigger-on-shade terraquest src.bowl ctx.goal)
    %apply-effect
      =+  (apply-effect [terraquest src.bowl ctx.goal] effect.goal)
      [roars ~ goals]
  ==
++  pull-trigger-at-pos
  |=  [=terraquest =ship =trigger pos=svec2 init-id=(unit shade-id)]
  ^-  goals:pond
  =/  comps  (get-comps terraquest pos)
  (pull-trigger-on-comps terraquest ship trigger comps init-id)
++  pull-trigger-on-shade
  |=  [=terraquest =ship ctx=fx-ctx]
  ^-  goals:pond
  ?~  comp=(get-comp-by-shade-id terraquest shade-id.ctx)
    ~
  (pull-trigger-on-comps terraquest ship trigger.ctx [u.comp]~ init-id.ctx)
++  pull-trigger-on-comps
  |=  [=terraquest =ship =trigger comps=(list comp) init-id=(unit shade-id)]
  ^-  goals:pond
  %-  zing  %+  turn  comps
  |=  =comp
  ^-  goals:pond
  %+  turn  (get-effects comp terraquest ship trigger shade-id.comp init-id)
  |=  =effect
  ^-  goal:pond
  [%apply-effect effect trigger shade-id.comp init-id]
++  path-to-terraquest-id
  |=  =path
  ^-  (unit terraquest-id)
  ?.  ?=([%pond @ *] path)  ~
  :-  ~
  :-  `@p`(slav %p &2.path)
  |2.path
++  terraquest-id-to-sub-key
  |=  id=terraquest-id
  ^-  [=ship =dude:gall ppath=pond-path]
  [ship.id %terraquest [%pond path.id]]
++  terraquest-id-to-ppath
  |=  id=terraquest-id
  ^-  pond-path
  ppath:(terraquest-id-to-sub-key id)
++  terraquest-id-to-path
  |=  id=terraquest-id
  ^-  path
  [%pond (scot %p ship.id) path.id]
++  ship-ppath-to-path
  |=  [=ship ppath=pond-path]
  (terraquest-id-to-path ship ;;(path +.ppath))
++  ship-ppath-to-terraquest-id
  |=  [=ship ppath=pond-path]
  ^-  terraquest-id
  [ship ;;(path +.ppath)]
--
