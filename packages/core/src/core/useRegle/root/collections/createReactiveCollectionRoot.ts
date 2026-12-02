import type { ComputedRef, EffectScope, Ref, ToRefs, WatchStopHandle } from 'vue';
import { computed, effectScope, reactive, ref, toRaw, toRef, toValue, watch, watchEffect } from 'vue';
import { cloneDeep, isEmpty } from '../../../../../../shared';
import type {
  $InternalRegleCollectionErrors,
  $InternalRegleCollectionIssues,
  $InternalRegleCollectionRuleDecl,
  $InternalRegleCollectionStatus,
  $InternalRegleExternalCollectionIssues,
  $InternalRegleFieldStatus,
  $InternalRegleResult,
  $InternalRegleSchemaCollectionErrors,
  CollectionRegleBehaviourOptions,
  isEditedHandlerFn,
  RegleExternalCollectionErrors,
  RegleShortcutDefinition,
  ResetOptions,
} from '../../../../types';
import { randomId, unwrapGetter } from '../../../../utils';
import { isVueSuperiorOrEqualTo3dotFive } from '../../../../utils/version-compare';
import { isNestedRulesStatus, isRuleDef } from '../../guards';
import type { CommonResolverOptions, CommonResolverScopedState, StateWithId } from '../common/common-types';
import { resolveImmediateDirtyMode, type ResolvedImmediateDirtyMode } from '../common/immediateDirty';
import { createReactiveFieldStatus } from '../createReactiveFieldStatus';
import { createStandardSchema } from '../standard-schemas';
import { createCollectionElement, type CollectionIndexTrackers } from './createReactiveCollectionElement';

interface CreateReactiveCollectionStatusArgs extends CommonResolverOptions {
  state: Ref<(StateWithId[] & StateWithId) | undefined>;
  rulesDef: Ref<$InternalRegleCollectionRuleDecl>;
  externalErrors: Ref<$InternalRegleCollectionErrors | undefined> | undefined;
  externalIssues: Ref<$InternalRegleExternalCollectionIssues | undefined> | undefined;
  schemaErrors?: ComputedRef<$InternalRegleSchemaCollectionErrors | undefined> | undefined;
  schemaMode: boolean | undefined;
  initialState: Ref<(unknown | undefined)[]>;
  originalState: (unknown | undefined)[];
}

export function createReactiveCollectionStatus({
  state,
  rulesDef,
  customMessages,
  path,
  cachePath,
  storage,
  options,
  externalErrors,
  externalIssues,
  schemaErrors,
  schemaMode,
  initialState,
  originalState,
  shortcuts,
  fieldName,
  overrides,
}: CreateReactiveCollectionStatusArgs): $InternalRegleCollectionStatus | undefined {
  interface ScopeReturnState extends CommonResolverScopedState {
    $dirty: ComputedRef<boolean>;
    $issues: ComputedRef<$InternalRegleCollectionIssues>;
    $errors: ComputedRef<$InternalRegleCollectionErrors>;
    $silentErrors: ComputedRef<$InternalRegleCollectionErrors>;
    $ready: ComputedRef<boolean>;
    $shortcuts: ToRefs<RegleShortcutDefinition['collections']>;
    $silentValue: ComputedRef<any>;
    $rewardEarly: ComputedRef<boolean>;
    $silent: ComputedRef<boolean>;
    $autoDirty: ComputedRef<boolean>;
    $modifiers: ComputedRef<CollectionRegleBehaviourOptions>;
  }
  interface ImmediateScopeReturnState {
    isPrimitiveArray: ComputedRef<boolean>;
  }

  let scope = effectScope();
  let scopeState!: ScopeReturnState;

  let immediateScope = effectScope();
  let immediateScopeState!: ImmediateScopeReturnState;

  let collectionScopes: EffectScope[] = [];

  if (!Array.isArray(state.value) && !rulesDef.value.$each) {
    return undefined;
  }
  const $id = ref<string>() as Ref<string>;
  const $value = ref(state.value);

  const $localOptions = ref({}) as Ref<CollectionRegleBehaviourOptions>;

  let $unwatchState: WatchStopHandle | undefined;
  let $unwatchDirty: WatchStopHandle | undefined;

  const $selfStatus = ref({}) as Ref<$InternalRegleFieldStatus>;
  const $eachStatus = storage.getCollectionsEntry(path);
  // Keeps per-element index refs so that reused elements follow their new position
  // (see createCollectionElement + the reuse path of `updateStatus`).
  const currentIndexes: CollectionIndexTrackers = new Map();

  immediateScopeState = immediateScope.run(() => {
    const isPrimitiveArray = computed(() => {
      if (!state.value?.length) {
        return false;
      }
      if (Array.isArray(state.value) && state.value.length) {
        return state.value.every((s) => typeof s !== 'object');
      } else if (rulesDef.value.$each && !(rulesDef.value.$each instanceof Function)) {
        return Object.values(rulesDef.value.$each).every((rule) => isRuleDef(rule) || typeof rule === 'function');
      }
      return false;
    });

    return {
      isPrimitiveArray,
    } satisfies ImmediateScopeReturnState;
  })!;

  createStatus();
  $watch();

  function createStatus() {
    $localOptions.value = Object.fromEntries(
      Object.entries(rulesDef.value).filter(([ruleKey]) => ruleKey.startsWith('$'))
    );
    if (typeof state.value === 'object') {
      if (state.value != null && !state.value?.$id && state.value !== null) {
        $id.value = randomId();
        Object.defineProperties(state.value, {
          $id: {
            value: $id.value,
            enumerable: false,
            configurable: false,
            writable: false,
          },
        });
      } else if (state.value?.$id) {
        $id.value = state.value.$id;
      }
    }

    $value.value = $selfStatus.value.$value;

    if (Array.isArray(state.value) && (!immediateScopeState.isPrimitiveArray.value || schemaMode)) {
      $eachStatus.value = state.value
        .map((value, index) => {
          const { scope, unwrapped } = unwrapGetter(
            rulesDef.value.$each,
            toRef(() => value),
            index
          );
          if (scope) {
            collectionScopes.push(scope);
          }

          const initialStateRef = toRef(initialState.value ?? [], index);
          const $externalErrors = toRef(externalErrors?.value ?? {}, `$each`);
          const $externalIssues = toRef(externalIssues?.value ?? {}, `$each`);
          const $schemaErrors = computed(() => schemaErrors?.value?.$each);

          const element = createCollectionElement({
            $id: $id.value,
            path,
            cachePath: cachePath,
            customMessages,
            rules: unwrapped ?? {},
            stateValue: toRef(() => value),
            index,
            options,
            storage,
            externalErrors: $externalErrors,
            externalIssues: $externalIssues,
            schemaErrors: $schemaErrors,
            initialState: initialStateRef,
            originalState,
            shortcuts,
            fieldName,
            schemaMode,
            overrides,
            currentIndexes,
          });

          if (element) {
            return element;
          }
          return null;
        })
        .filter((each) => !!each);
    } else {
      $eachStatus.value = [];
      currentIndexes.clear();
    }

    $selfStatus.value = createReactiveFieldStatus({
      state,
      rulesDef,
      customMessages,
      path,
      cachePath: path,
      storage,
      options,
      externalErrors: toRef(externalErrors?.value ?? {}, `$self`),
      externalIssues: toRef(externalIssues?.value ?? {}, `$self`),
      schemaErrors: computed(() => schemaErrors?.value?.$self),
      $isArray: true,
      initialState,
      originalState,
      shortcuts,
      fieldName,
      schemaMode,
      overrides,
    });
  }

  function updateStatus() {
    if (Array.isArray(state.value) && (!immediateScopeState.isPrimitiveArray.value || schemaMode)) {
      const previousStatus = [...$eachStatus.value];
      const survivingIds = new Set<string>();

      $eachStatus.value = state.value
        .map((value, index) => {
          const currentValue = toRef(() => value);
          const existingStatus =
            value.$id && $eachStatus.value.find((each) => each.$id === value.$id)
              ? storage.getArrayStatus($id.value, value.$id)
              : undefined;
          // Only reuse the stored status when it is still bound to this exact object.
          // With `$key`, a replacement object shares the same `$id` and overwrites the stored status,
          // so restoring the original object must recreate the element (#416).
          if (value.$id && existingStatus && toRaw(existingStatus.$value) === toRaw(value)) {
            // Keep the reactive index tracker in sync with the new position so that
            // `$schemaErrors` lookups inside the element follow the current location
            // after swaps/reorderings (see createCollectionElement).
            const indexRef = currentIndexes.get(value.$id);
            if (indexRef) {
              indexRef.value = index;
            }
            survivingIds.add(value.$id);
            existingStatus.$value = currentValue;
            return existingStatus;
          } else {
            const { scope, unwrapped } = unwrapGetter(rulesDef.value.$each, currentValue, index);
            if (scope) {
              collectionScopes.push(scope);
            }
            const $externalErrors = toRef(externalErrors?.value ?? {}, `$each`);
            const $externalIssues = toRef(externalIssues?.value ?? {}, `$each`);
            const $schemaErrors = computed(() => schemaErrors?.value?.$each ?? []);

            const element = createCollectionElement({
              $id: $id.value,
              path,
              cachePath: path,
              customMessages,
              rules: unwrapped ?? {},
              stateValue: currentValue,
              index,
              options,
              storage,
              externalErrors: $externalErrors,
              externalIssues: $externalIssues,
              schemaErrors: $schemaErrors,
              initialState: toRef(initialState.value ?? [], index),
              originalState,
              shortcuts,
              fieldName,
              schemaMode,
              overrides,
              currentIndexes,
            });

            if (element) {
              if (element.$id) {
                // An item sharing the `$key` of a previous item was replaced by a new object:
                // mark it dirty, like a replaced nested object (#416).
                if (
                  previousStatus.some((status) => status.$id === element.$id) &&
                  scopeState.$autoDirty.value &&
                  !scopeState.$silent.value
                ) {
                  element.$touch(false, true);
                }
                survivingIds.add(element.$id);
              }
              return element;
            }
            return null;
          }
        })
        .filter((each) => !!each);

      previousStatus
        .filter(($each) => !state.value?.find((f) => $each.$id === f.$id))
        .forEach(($each) => {
          storage.deleteArrayStatus($id.value, $each.$id);
        });

      // Drop index trackers for items that no longer exist in the array.
      for (const trackedId of currentIndexes.keys()) {
        if (!survivingIds.has(trackedId)) {
          currentIndexes.delete(trackedId);
        }
      }
    } else {
      $eachStatus.value = [];
      currentIndexes.clear();
    }
  }

  function define$watchState() {
    $unwatchState = watch(
      state,
      () => {
        $unwatchDirty?.();
        if (state.value != null && !Object.hasOwn(state.value as any, '$id') && !$id.value) {
          createStatus();
        } else {
          updateStatus();
        }
        define$watchDirty();
      },
      { deep: isVueSuperiorOrEqualTo3dotFive ? 1 : true, flush: 'pre' }
    );

    define$watchDirty();
  }

  function define$watchDirty() {
    $unwatchDirty = watch(
      state,
      () => {
        if (scopeState.$autoDirty.value && !scopeState.$silent.value) {
          // Do not watch deep to only track mutation on the object itself on not its children
          $selfStatus.value.$touch(false, true);
        }
      },
      { flush: 'post' }
    );
  }

  function $watch() {
    define$watchState();
    scope = effectScope();
    scopeState = scope.run(() => {
      const $silentValue = computed({
        get: () => state.value,
        set(value) {
          $unwatchState?.();
          $unwatchDirty?.();
          state.value = value;
          define$watchState();
        },
      });

      const $dirty = computed<boolean>(() => {
        return (
          $selfStatus.value.$dirty &&
          (!$eachStatus.value.length ||
            $eachStatus.value.every((statusOrField) => {
              return statusOrField.$dirty;
            }))
        );
      });

      const $anyDirty = computed<boolean>(() => {
        return (
          $selfStatus.value.$anyDirty ||
          $eachStatus.value.some((statusOrField) => {
            return statusOrField.$anyDirty;
          })
        );
      });

      const $invalid = computed<boolean>(() => {
        return (
          $selfStatus.value.$invalid ||
          $eachStatus.value.some((statusOrField) => {
            return statusOrField.$invalid;
          })
        );
      });

      const $correct = computed<boolean>(() => {
        const isSelfCorrect = schemaMode
          ? $selfStatus.value.$correct
          : isEmpty($selfStatus.value.$rules)
            ? true
            : $selfStatus.value.$correct;
        return (
          isSelfCorrect &&
          (!$eachStatus.value.length ||
            $eachStatus.value.every((statusOrField) => {
              return statusOrField.$correct || (statusOrField.$anyDirty && !statusOrField.$invalid);
            }))
        );
      });

      const $error = computed<boolean>(() => {
        return (
          $selfStatus.value.$error ||
          $eachStatus.value.some((statusOrField) => {
            return statusOrField.$error;
          })
        );
      });

      const $ready = computed<boolean>(() => {
        return !($invalid.value || $pending.value);
      });

      const $pending = computed<boolean>(() => {
        return (
          $selfStatus.value.$pending ||
          $eachStatus.value.some((statusOrField) => {
            return statusOrField.$pending;
          })
        );
      });

      const $edited = computed<boolean>(() => {
        return (
          !!$eachStatus.value.length &&
          $eachStatus.value.every((statusOrField) => {
            return statusOrField.$edited;
          })
        );
      });
      const $anyEdited = computed<boolean>(() => {
        return (
          $selfStatus.value.$anyEdited ||
          $eachStatus.value.some((statusOrField) => {
            return statusOrField.$anyEdited;
          })
        );
      });

      const $modified = computed<boolean>(() => {
        return (
          !!$eachStatus.value.length &&
          $eachStatus.value.every((statusOrField) => {
            return statusOrField.$modified;
          })
        );
      });

      const $anyModified = computed<boolean>(() => {
        return (
          $selfStatus.value.$anyModified ||
          $eachStatus.value.some((statusOrField) => {
            return statusOrField.$anyModified;
          })
        );
      });

      const $issues = computed(() => {
        return {
          $self: $selfStatus.value.$issues,
          $each: $eachStatus.value.map(($each) => $each.$issues as any),
        } satisfies $InternalRegleCollectionIssues;
      });

      const $errors = computed(() => {
        return {
          $self: $selfStatus.value.$errors,
          $each: $eachStatus.value.map(($each) => $each.$errors),
        } satisfies $InternalRegleCollectionErrors;
      });

      const $silentErrors = computed(() => {
        return {
          $self: $selfStatus.value.$silentErrors,
          $each: $eachStatus.value.map(($each) => $each.$silentErrors),
        } satisfies $InternalRegleCollectionErrors;
      });

      const $rewardEarly = computed<boolean>(() => {
        if ($localOptions.value.$rewardEarly != null) {
          return $localOptions.value.$rewardEarly;
        } else if (toValue(options.rewardEarly) != null) {
          return toValue(options.rewardEarly) === true;
        }
        return false;
      });

      const $silent = computed<boolean>(() => {
        if ($rewardEarly.value) {
          return true;
        } else if ($localOptions.value.$silent != null) {
          return $localOptions.value.$silent;
        } else if (toValue(options.silent) != null) {
          return toValue(options.silent) === true;
        } else return false;
      });

      const $autoDirty = computed<boolean>(() => {
        if ($localOptions.value.$autoDirty != null) {
          return $localOptions.value.$autoDirty;
        } else if (toValue(options.autoDirty) != null) {
          return toValue(options.autoDirty) === true;
        }
        return true;
      });

      const $immediateDirty = computed<ResolvedImmediateDirtyMode>(() => {
        if ($localOptions.value.$immediateDirty != null) {
          return resolveImmediateDirtyMode($localOptions.value.$immediateDirty);
        } else if (toValue(options.immediateDirty) != null) {
          return resolveImmediateDirtyMode(toValue(options.immediateDirty));
        }
        return false;
      });

      const $clearExternalErrorsOnChange = computed<boolean>(() => {
        if ($localOptions.value.$clearExternalErrorsOnChange != null) {
          return $localOptions.value.$clearExternalErrorsOnChange;
        } else if (toValue(options.clearExternalErrorsOnChange) != null) {
          return toValue(options.clearExternalErrorsOnChange) === true;
        }
        return true;
      });

      const $clearExternalErrorsOnValidate = computed<boolean>(() => {
        if ($localOptions.value.$clearExternalErrorsOnValidate != null) {
          return $localOptions.value.$clearExternalErrorsOnValidate;
        } else if (toValue(options.clearExternalErrorsOnValidate) != null) {
          return toValue(options.clearExternalErrorsOnValidate) === true;
        }
        return false;
      });

      const $isEdited = computed<isEditedHandlerFn<unknown> | undefined>(() => {
        if ($localOptions.value.$isEdited != null) {
          return $localOptions.value.$isEdited;
        } else if (overrides?.isEdited != null) {
          return overrides.isEdited;
        }
        return undefined;
      });

      const $name = computed<string>(() => fieldName ?? options.id ?? 'root');

      const $modifiers = computed<CollectionRegleBehaviourOptions>(() => {
        return {
          $deepCompare: $localOptions.value.$deepCompare ?? false,
          $debounce: $localOptions.value.$debounce ?? toValue(options.debounce) ?? 0,
          $lazy: $localOptions.value.$lazy ?? false,
          $rewardEarly: $rewardEarly.value,
          $autoDirty: $autoDirty.value,
          $silent: $silent.value,
          $clearExternalErrorsOnChange: $clearExternalErrorsOnChange.value,
          $clearExternalErrorsOnValidate: $clearExternalErrorsOnValidate.value,
          $immediateDirty: $immediateDirty.value,
          $isEdited: $isEdited.value,
          $disabled: toValue(options.disabled) ?? false,
        };
      });

      function processShortcuts() {
        if (shortcuts?.collections) {
          Object.entries(shortcuts?.collections).forEach(([key, value]) => {
            const scope = effectScope();

            $shortcuts[key] = scope.run(() => {
              const result = ref();

              watchEffect(() => {
                result.value = value(
                  reactive({
                    $dirty,
                    $error,
                    $path: path,
                    $silentValue: $silentValue as any,
                    $pending,
                    $invalid,
                    $correct,
                    $errors: $errors as any,
                    $silentErrors: $silentErrors as any,
                    $initialValue: initialState,
                    $originalValue: originalState,
                    $ready,
                    $anyDirty,
                    $name,
                    $each: $eachStatus,
                    $self: $selfStatus as any,
                    $value: state,
                    $output: state,
                    $edited,
                    $anyEdited,
                    $modified,
                    $anyModified,
                    $issues: $issues as any,
                  })
                );
              });
              return result;
            })!;

            collectionScopes.push(scope);
          });
        }
      }

      const $shortcuts: ToRefs<Record<string, Readonly<Ref<any>>>> = {};
      processShortcuts();

      return {
        $dirty,
        $anyDirty,
        $invalid,
        $correct,
        $error,
        $pending,
        $errors,
        $silentErrors,
        $ready,
        $name,
        $shortcuts,
        $silentValue,
        $edited,
        $anyEdited,
        $modified,
        $anyModified,
        $rewardEarly,
        $silent,
        $autoDirty,
        $issues,
        $modifiers,
      } satisfies ScopeReturnState;
    })!;

    if (immediateScopeState.isPrimitiveArray.value && rulesDef.value.$each) {
      console.warn(
        `${path} is a Array of primitives. Tracking can be lost when reassigning the Array. We advise to use an Array of objects instead`
      );
    }
  }

  function $unwatch() {
    $unwatchState?.();
    if ($selfStatus.value) {
      $selfStatus.value.$unwatch();
    }
    if ($eachStatus.value) {
      $eachStatus.value.forEach((element) => {
        if ('$dirty' in element) {
          element.$unwatch();
        }
      });
    }
    scope.stop();
    scope = effectScope();
    immediateScope.stop();
    immediateScope = effectScope(true);
    collectionScopes.forEach((s) => s.stop());
    collectionScopes = [];
  }

  function $touch(runCommit = true, withConditions = false): void {
    $selfStatus.value.$touch(runCommit, withConditions);
    $eachStatus.value.forEach(($each) => {
      $each.$touch(runCommit, withConditions);
    });
  }

  function $reset(options?: ResetOptions<unknown[]>, fromParent?: boolean): void {
    $unwatch();

    if (!fromParent) {
      if (options?.toOriginalState) {
        state.value = cloneDeep(originalState) as any[];
        initialState.value = cloneDeep(originalState);
      } else if (options?.toInitialState) {
        state.value = cloneDeep(initialState.value) as any[];
      } else if (options?.toState) {
        let newInitialState: unknown[];
        if (typeof options?.toState === 'function') {
          newInitialState = options?.toState();
        } else {
          newInitialState = options?.toState;
        }
        initialState.value = cloneDeep(newInitialState);
        state.value = cloneDeep(newInitialState) as any[] & StateWithId;
      } else {
        initialState.value = cloneDeep(state.value) as any[] & StateWithId;
      }
    }

    if (options?.clearExternalErrors !== false) {
      $clearExternalErrors();
      $clearExternalIssues();
    }

    if (!options?.keepValidationState) {
      $selfStatus.value.$reset(options, fromParent);
      $eachStatus.value.forEach(($each) => {
        $each.$reset(options, true);
      });
    }

    if (!fromParent) {
      createStatus();
    }
  }

  function $abort() {
    $selfStatus.value.$abort();
    $eachStatus.value.forEach(($each) => {
      $each.$abort();
    });
  }

  async function $validate(forceValues?: any): Promise<$InternalRegleResult> {
    if (forceValues) {
      state.value = forceValues;
    }
    return $validateWithoutRaceconditions();
  }

  async function $validateWithoutRaceconditions(forceValues?: any): Promise<$InternalRegleResult> {
    if (forceValues) {
      state.value = forceValues;
    }
    const data = state.value;
    try {
      $abort();
      const results = await Promise.allSettled([
        $selfStatus.value.$validateWithoutRaceconditions(forceValues),
        ...$eachStatus.value.map((status) => {
          return status.$validateWithoutRaceconditions();
        }),
      ]);

      const validationResults = results.every((value) => {
        if (value.status === 'fulfilled') {
          return value.value.valid === true;
        } else {
          return false;
        }
      });
      return { valid: validationResults, data, errors: scopeState.$errors.value, issues: scopeState.$issues.value };
    } catch {
      return { valid: false, data, errors: scopeState.$errors.value, issues: scopeState.$issues.value };
    }
  }

  /**
   * Validates the collection and all its items synchronously.
   * Validates both $self rules and each item's rules.
   * @param forceValues - Optional array value to set before validating
   * @returns true if all sync rules pass for $self and all items, false otherwise
   */
  function $validateSync(forceValues?: any): boolean {
    if (forceValues) {
      state.value = forceValues;
    }
    try {
      const result = [
        $selfStatus.value.$validateSync(forceValues),
        ...$eachStatus.value.map((status) => {
          return status.$validateSync();
        }),
      ].every((result) => !!result);

      return result;
    } catch {
      return false;
    }
  }

  function $setExternalErrors(errors: RegleExternalCollectionErrors<unknown[]>) {
    if (externalErrors) {
      externalErrors.value = errors;
    }
    $clearExternalIssues();
  }

  function $clearExternalErrors() {
    $selfStatus.value.$clearExternalErrors();
    $eachStatus.value.forEach(($each) => {
      $each.$clearExternalErrors();
    });
  }

  function $setExternalIssues(issues: RegleExternalCollectionErrors<unknown[], true>) {
    if (externalIssues) {
      externalIssues.value = issues;
    }
    $clearExternalErrors();
  }

  function $clearExternalIssues() {
    $selfStatus.value.$clearExternalIssues();
    $eachStatus.value.forEach(($each) => {
      $each.$clearExternalIssues();
    });
  }

  function $extractDirtyFields(filterNullishValues: boolean = true): any[] {
    let dirtyFields = $eachStatus.value.map(($each) => {
      if (isNestedRulesStatus($each)) {
        return $each.$extractDirtyFields(filterNullishValues);
      }
    });

    if (filterNullishValues) {
      if (
        dirtyFields.every((value) => {
          return isEmpty(value);
        })
      ) {
        dirtyFields = [];
      }
    }
    return dirtyFields;
  }

  const { $shortcuts, ...restScopeState } = scopeState;

  return reactive({
    $self: $selfStatus,
    ...restScopeState,
    ...$shortcuts,
    $path: path,
    $each: $eachStatus,
    $value: state,
    $output: state,
    $initialValue: initialState,
    $originalValue: originalState,
    $validate,
    $validateSync,
    $validateWithoutRaceconditions,
    $unwatch,
    $watch,
    $touch,
    $reset,
    $abort,
    $extractDirtyFields,
    $clearExternalErrors,
    $clearExternalIssues,
    $setExternalErrors,
    $setExternalIssues,
    '~modifiers': scopeState.$modifiers,
    ...createStandardSchema($validate),
  }) satisfies $InternalRegleCollectionStatus;
}
