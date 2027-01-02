import { useState } from 'stores/state.jsx';
import { createSignal } from 'solid-js';
import { encounterHud, inventory } from '~/phaser/chickenScene.js';
import { connection } from 'lib/api';
import Heading from '@/Heading';
import SmallButton from '@/SmallButton';
import CallCenter from '@/CallCenter';
import home from 'assets/icons/home.png';
import gate from 'assets/icons/gate.png';

export default function Overlay(props) {
  const state = useState();
  const [bagOpen, setBagOpen] = createSignal(false);
  const dotColor = () => {
    switch (connection()) {
      case 'intial':
        return 'bg-gray-500';
      case 'active':
      case 'reconnected':
        return 'bg-green-500';
      case 'opening':
      case 'reconnecting':
        return 'bg-orange-500 animate-pulse';
      default:
        return 'bg-red-500';
    }
  };
  return (
    <div class='absolute top-[64px] bottom-[32px] left-0 sm:top-0 sm:bottom-0 w-full flex pointer-events-none'>
      <div class='basis-1/2'></div>
      <div class='shrink-0 flex flex-col'>
        <Show when={state.c.id}>
          <div className='flex justify-center items-center space-x-2 pt-2'>
            <Heading class='text-xl !mx-0 h-fit flex space-x-2 items-center pointer-events-auto'>
              {/* <div class='flex flex-col'> */}
              {/* </div> */}
              <Show when={state.e?.name} fallback={<span>{state.c.name}</span>}>
                <div class='flex flex-col text-center'>
                  <span>{state.e.name}</span>
                  <span class='text-sm'>{state.c.name}</span>
                </div>
              </Show>
              <div
                class={'ml-2 mr-1 w-2 h-2 rounded-full ' + dotColor()}
              >
              </div>
              {/* <Show when={connection() === 'reconnecting' || connection() === 'errored'}> */}
              {
                /* <SmallButton class="ml-1 !pr-0.5 !pt-[-0.5] !bg-transparent border-0 hover:!bg-yellow-700" onClick={state.resetConnection.bind(state)}>
                ⟳
              </SmallButton> */
              }
              {/* </Show> */}
            </Heading>
            <Show when={!state.thisIsUs}>
              <SmallButton
                class='pointer-events-auto'
                onMouseDown={(e) => e.stopPropagation()}
                onClick={() => state.mist.goHome()}
                tooltip='Return to Your TerraQuest'
              >
                <img src={home} class='w-4 h-4 my-0.5' />
              </SmallButton>
            </Show>
            <SmallButton
              class='pointer-events-auto'
              onMouseDown={(e) => e.stopPropagation()}
              onClick={() => state.goToGate()}
              tooltip='Return to TerraQuest Entrypoint'
            >
              <img src={gate} class='w-4 h-4 my-0.5' />
            </SmallButton>
          </div>
          <div class='mx-auto flex items-center gap-2 rounded-md bg-yellow-950 text-yellow-50 text-sm px-2 py-1'>
            <time class='tabular-nums' title='Local time'>
              {props.now.toLocaleTimeString(undefined, {
                hour: 'numeric', minute: '2-digit',
              })}
            </time>
            <select
              aria-label='World lighting'
              class='pointer-events-auto cursor-pointer bg-yellow-950 text-yellow-50'
              onChange={(event) => props.onLighting(event.currentTarget.value)}
            >
              <option value='auto' selected={props.mode === 'auto'}>Automatic</option>
              <option value='day' selected={props.mode === 'day'}>Always Day</option>
              <option value='night' selected={props.mode === 'night'}>Always Night</option>
            </select>
          </div>
          <Show when={inventory()}>{bag => (
            <div class='mx-auto mt-1 text-sm text-yellow-50 text-center'>
              <div class='flex justify-center gap-1'>
                <SmallButton class='pointer-events-auto' selected={bagOpen()}
                  aria-expanded={bagOpen()} onClick={() => setBagOpen(v => !v)}>
                  Inventory
                </SmallButton>
                <Show when={bag().nearby}>
                  <SmallButton class='pointer-events-auto' onClick={() => {
                    bag().collect();
                    setBagOpen(true);
                  }}>Pick up sword</SmallButton>
                </Show>
              </div>
              <Show when={bagOpen()}>
                <div class='pointer-events-auto mt-1 rounded-md bg-yellow-950 p-2'>
                  <Show when={bag().owned} fallback={<p>Walk up to the sword to collect it.</p>}>
                    <div class='flex items-center justify-center gap-2'>
                      <img src='sprites/steel-sword.png' alt='' width='32' height='32' />
                      <div>Steel Sword<br />{bag().damage} damage</div>
                      <SmallButton onClick={() => bag().equip()}>
                        {bag().equipped ? 'Unequip' : 'Equip'}
                      </SmallButton>
                    </div>
                  </Show>
                  <For each={Object.entries(bag().loot)}>{([name, count]) => (
                    <div>{name} ×{count}</div>
                  )}</For>
                </div>
              </Show>
            </div>
          )}</Show>
          <Show when={encounterHud()}>{hud => (
            <div class='mx-auto mt-1 rounded-md bg-yellow-950 text-yellow-50 text-center text-sm px-2'>
              <Show when={hud().storm}>⚡ Thunderstorm </Show>
              <Show when={hud().enemy != null || hud().hp === 0}>
                <div>You {hud().hp} HP · {hud().name === 'Lightning Chicken' && hud().count > 1 ? 'Nearest Lightning Chicken' : hud().name} {hud().enemy ?? 0} HP</div>
                <Show when={hud().warning}>
                  <div>Incoming {hud().warning}!</div>
                </Show>
                <Show when={hud().skill}>
                  <div>Incoming {{ strike: 'Lightning Strike', dash: 'Electric Dash', burst: 'Thunder Burst' }[hud().skill]}!</div>
                </Show>
                <SmallButton class='pointer-events-auto my-1' disabled={!hud().ready}
                  onClick={() => hud().swing()}>
                  {hud().ready ? 'Attack' : 'Attack · close range'}
                </SmallButton>
              </Show>
              <Show when={hud().storm || hud().enemy != null}>
                <div>{hud().loot}</div>
              </Show>
            </div>
          )}</Show>
        </Show>
        <div class='flex flex-col items-center space-y-2 mt-2 pointer-events-auto'>
          <For each={state.notifications}>
            {(notif, index) => (
              <SmallButton
                class='font-normal !px-3 !py-1.5 !bg-yellow-600 transition'
                onClick={() => state.unnotify(index())}
              >
                {notif?.msg || notif}
              </SmallButton>
            )}
          </For>
        </div>
      </div>
      <div class='basis-1/2 text-left pointer-events-none'>
        <CallCenter />
      </div>
    </div>
  );
}
