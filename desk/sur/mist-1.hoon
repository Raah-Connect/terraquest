/-  *terraquest-3, mild=mist-0
=<
|%
++  name  %mist
+$  rock  ^rock
+$  vock  ^vock
+$  grit  ^grit
+$  vrit  ^vrit
+$  goal  ^goal
+$  foam  ^foam  :: from sur/terraquest
+$  voam  foam-all
++  urck  ^urck
++  ugrt  ^ugrt
++  ufam  foam
:: ++  wash  wash-grit
--
|%
:: +$  rock  $~(default-avatar:gen avatar)
+$  rock  $+  mist-rock  [%1 =stir-ids core]
+$  rock-v  _-:*rock
+$  core
  $:  ctid=(unit terraquest-id)  :: current terraquest-id
      ttid=(unit terraquest-id)  :: target terraquest-id
      port-offer=(unit port-offer)
      =avatar
  ==
+$  vock
  $^  rock:mild  rock
+$  pvock  :: proper vock (head-tagged)
  rock
+$  grit  $+  mist-grit  [cur-grit-v cur-grit]
+$  vrit
  $@   grit:mild
  $%(grit:mild grit)
+$  cur-grit-v  rock-v
+$  cur-grit
  $%  [%set-ctid terraquest-id=(unit terraquest-id)]
      [%set-avatar =avatar]
      [%set-color color=@ux]
      [%add-thing =thing]
      [%del-thing index=@ud]
      [%set-thing index=@ud =thing]
      [%port-offered port-offer]
      [%accept-port-offer for=terraquest-id]
      [%reject-port-offer for=terraquest-id]
      [%clear-port-offer ~]
  ==
+$  grits  (list grit)
+$  cur-grits  (list cur-grit)
::
+$  stir
  $:  mpath=mist-path
      id=stir-id
      =goals
  ==
::
+$  stirred
    $%  [what=%rock =rock]
        [what=%wave id=stir-id =grits]
    ==
::
+$  goal
  $+  mist-goal
  $%  cur-grit
      [%add-thing-from-closet =form-id]
      [%update-things-from-closet ~]
      [%port-accepted for=terraquest-id]
      [%port-rejected for=terraquest-id]
      [%kicked for=terraquest-id]
      [%export-self port-offer]
  ==
+$  goals  (list goal)
:: 
+$  roar
  $%  [%port-offer-accept port-offer]
      [%port-offer-reject of=terraquest-id from=portal-id]
      [%terraquest-join =terraquest-id]
      [%terraquest-exit =terraquest-id]
  ==
+$  roars  (list roar)
::
:: upgrades
++  urck
  |=  rock=vock
  ^-  ^rock
  ?-  -.rock
    rock-v   rock
    $@(~ ^)  (rock-to-next rock)
  ==
++  rock-to-next
  |=  =rock:mild
  ^-  ^rock
  :-  *rock-v
  :-  stir-ids.rock
  +.rock
::
++  ugrt
  |=  g=vrit
  ^-  grit
  ?-  g
    [cur-grit-v *]  g
    *               (grit-to-next g)
  ==
++  grit-to-next
  |=  [g=grit:mild]
  ^-  grit
  :: =/  grit  +.g
  :-  *cur-grit-v
  ?@  g
    clear-port-offer+~
  g
--
