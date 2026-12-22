import type { StandardSchemaV1 } from '@standard-schema/spec';
import type { EmptyObject, IsUnion, IsUnknown, Or, UnionToTuple } from 'type-fest';
import type { MaybeRef, Raw, UnwrapNestedRefs } from 'vue';
import type {
  $InternalRegleCollectionErrors,
  $InternalRegleCollectionIssues,
  $InternalRegleErrors,
  $InternalRegleErrorTree,
  $InternalRegleIssues,
  $InternalRegleResult,
  CollectionRegleBehaviourOptions,
  ComputeFieldRules,
  CustomCollectionProperties,
  CustomFieldProperties,
  CustomNestedProperties,
  DeepPartial,
  ExtendedRulesDeclarations,
  ExtendOnlyRealRecord,
  ExtractFromGetter,
  FieldRegleBehaviourOptions,
  HasNamedKeys,
  InferOutput,
  IsEmptyOrLooseRecord,
  isUndefinedOrNull,
  JoinDiscriminatedUnions,
  MaybeInput,
  MaybeOrPartial,
  MaybeOutput,
  MaybeVariantStatus,
  RegleBehaviourOptions,
  RegleCollectionErrors,
  RegleCollectionResult,
  RegleCollectionRuleDecl,
  RegleCollectionRuleDefinition,
  RegleErrorTree,
  RegleExternalCollectionErrors,
  RegleExternalErrorTree,
  RegleExternalFieldIssue,
  RegleExternalIssueTree,
  RegleFieldIssue,
  RegleFieldResult,
  RegleFormPropertyType,
  RegleIssuesTree,
  ReglePartialRuleTree,
  RegleResult,
  RegleRuleDecl,
  RegleRuleDeclInput,
  RegleRuleMetadataDefinition,
  RegleShortcutDefinition,
  RegleStaticImpl,
  RegleValidationGroupEntry,
  RegleValidationGroupOutput,
  ResetOptions,
} from '..';

/**
 * @public
 */
export type RegleRoot<
  TState extends object | Record<string, unknown> = {},
  TRules extends ReglePartialRuleTree<TState> = Record<string, any>,
  TValidationGroups extends Record<string, RegleValidationGroupEntry[]> = never,
  TShortcuts extends RegleShortcutDefinition = {},
> = MaybeVariantStatus<TState, TRules, TShortcuts> &
  ([TValidationGroups] extends [never]
    ? {}
    : {
        /**
         * Collection of validation groups used declared with the `validationGroups` modifier
         */
        $groups: {
          readonly [TKey in keyof TValidationGroups]: RegleValidationGroupOutput;
        };
      });

type ComputeNestedFieldStatus<
  TState extends Record<string, any>,
  TRules extends Record<string, any>,
  TKey extends keyof TState,
  TShortcuts extends RegleShortcutDefinition,
> = TKey extends string
  ? IsUnion<NonNullable<TRules[TKey]>> extends true
    ? ExtendOnlyRealRecord<TState[TKey]> extends true
      ? MaybeVariantStatus<NonNullable<TState>[TKey], NonNullable<TRules[TKey]>, TShortcuts>
      : InferRegleStatusType<NonNullable<TRules[TKey]>, NonNullable<TState>, TKey, TShortcuts>
    : InferRegleStatusType<NonNullable<TRules[TKey]>, NonNullable<TState>, TKey, TShortcuts>
  : never;

type $IsFieldLevelRule<TRule> = NonNullable<TRule> extends MaybeRef<RegleRuleDecl> ? true : false;

type ProcessNestedFields<
  TState extends Record<string, any> | undefined,
  TRules extends ReglePartialRuleTree<NonNullable<TState>>,
  TShortcuts extends RegleShortcutDefinition = {},
  TIsFields extends boolean = false,
> =
  Or<HasNamedKeys<TState>, TIsFields> extends true
    ? {
        readonly [
          TKey in keyof TState as TRules[TKey] extends NonNullable<TRules[TKey]>
            ? $IsFieldLevelRule<TRules[TKey]> extends true
              ? IsEmptyOrLooseRecord<TRules[TKey]> extends true
                ? TKey
                : never
              : never
            : TKey
        ]: ComputeNestedFieldStatus<NonNullable<TState>, TRules, TKey, TShortcuts>;
      } & (IsEmptyOrLooseRecord<TRules> extends true
        ? {
            readonly [
              TKey in keyof TState as TRules[TKey] extends NonNullable<TRules[TKey]>
                ? $IsFieldLevelRule<TRules[TKey]> extends true
                  ? IsEmptyOrLooseRecord<TRules[TKey]> extends true
                    ? never
                    : TKey
                  : TKey
                : never
            ]:
              | ComputeNestedFieldStatus<NonNullable<TState>, TRules, TKey, TShortcuts>
              | (isUndefinedOrNull<TState[TKey]> extends true ? undefined : never);
          }
        : {
            readonly [
              TKey in keyof TState as TRules[TKey] extends NonNullable<TRules[TKey]>
                ? $IsFieldLevelRule<TRules[TKey]> extends true
                  ? IsEmptyOrLooseRecord<TRules[TKey]> extends true
                    ? never
                    : TKey
                  : TKey
                : never
            ]-?: ComputeNestedFieldStatus<NonNullable<TState>, TRules, TKey, TShortcuts>;
          })
    : {
        [x: string]: RegleCommonStatus<unknown, unknown>;
      };

/**
 * @public
 */
export type RegleStatus<
  TState extends object | Record<string, any> | undefined = Record<string, any>,
  TRules extends ReglePartialRuleTree<NonNullable<TState>> = Record<string, any>,
  TShortcuts extends RegleShortcutDefinition = {},
  _TFields = ProcessNestedFields<TState, TRules, TShortcuts, true>,
> = Omit<RegleCommonStatus<TState, TState, TRules>, '$issues' | '$errors'> & {
  /** Represents all the children of your object. You can access any nested child at any depth to get the relevant data you need for your form. */
  readonly $fields: _TFields;
  /** Represents the status of the parent object. Status only concern the object itself and not its children */
  readonly $self: RegleFieldStatus<
    TState,
    TRules['$self'] extends RegleRuleDeclInput<any, Partial<ExtendedRulesDeclarations>> ? TRules['$self'] : EmptyObject,
    TShortcuts
  >;
  /**
   * Collection of all the issues, collected for all children properties and nested forms.
   *
   * Only contains issues from properties where $dirty equals true.
   */
  readonly $issues: RegleIssuesTree<TState, false, TRules>;
  /**
   * Collection of all the error messages, collected for all children properties and nested forms.
   *
   * Only contains errors from properties where $dirty equals true.
   * */
  readonly $errors: RegleErrorTree<TState, false>;
  /** Collection of all the error messages, collected for all children properties. */
  readonly $silentErrors: RegleErrorTree<TState>;
  /** Sets the external errors for the field. */
  $setExternalErrors(errors: RegleExternalErrorTree<TState>): void;
  /** Sets the external issues for the field. */
  $setExternalIssues(issues: RegleExternalIssueTree<TState>): void;
  /** Will return a copy of your state with only the fields that are dirty. By default it will filter out nullish values or objects, but you can override it with the first parameter $extractDirtyFields(false). */
  $extractDirtyFields: (filterNullishValues?: boolean) => DeepPartial<TState>;
  /** Sets all properties as dirty, triggering all rules. It returns a promise that will either resolve to false or a type safe copy of your form state. Values that had the required rule will be transformed into a non-nullable value (type only). */
  $validate: (
    forceValues?: JoinDiscriminatedUnions<TState> extends EmptyObject
      ? any
      : HasNamedKeys<JoinDiscriminatedUnions<TState>> extends true
        ? IsUnknown<JoinDiscriminatedUnions<TState>> extends true
          ? any
          : JoinDiscriminatedUnions<TState>
        : any
  ) => Promise<RegleResult<JoinDiscriminatedUnions<TState>, TRules>>;
} & (HasNamedKeys<TState> extends true ? _TFields : {}) &
  CustomNestedProperties &
  ([TShortcuts['nested']] extends [never]
    ? {}
    : {
        [K in keyof TShortcuts['nested']]: ReturnType<NonNullable<TShortcuts['nested']>[K]>;
      });
/**
 * @internal
 * @reference {@link RegleStatus}
 */
export interface $InternalRegleStatus extends $InternalRegleCommonStatus {
  readonly $externalErrors?: $InternalRegleErrorTree;
  readonly $externalIssues?: $InternalRegleIssues;
  $fields: {
    [x: string]: $InternalRegleStatusType;
  };
  readonly $issues: Record<string, $InternalRegleIssues>;
  readonly $errors: Record<string, $InternalRegleErrors>;
  readonly $silentErrors: Record<string, $InternalRegleErrors>;
  readonly '~modifiers'?: RegleBehaviourOptions;
  $extractDirtyFields: (filterNullishValues?: boolean) => Record<string, any>;
  $validate: (forceValues?: any) => Promise<$InternalRegleResult>;
  $validateWithoutRaceconditions: (forceValues?: any) => Promise<$InternalRegleResult>;
  $id?: string;
  readonly $self?: $InternalRegleFieldStatus | undefined;
}

/**
 * @public
 */
export type InferRegleStatusType<
  TRule extends RegleCollectionRuleDecl | RegleRuleDecl | ReglePartialRuleTree<any>,
  TState extends Record<PropertyKey, any> = any,
  TKey extends PropertyKey = string,
  TShortcuts extends RegleShortcutDefinition = {},
  isUnionOverride extends boolean = false,
  TRulesTuple extends readonly any[] = never,
> =
  HasNamedKeys<TState> extends true
    ? [TState[TKey]] extends [undefined | null]
      ? RegleFieldStatus<TState[TKey], TRule, TShortcuts>
      : NonNullable<TState[TKey]> extends string | number | boolean | bigint | symbol
        ? RegleFieldStatus<TState[TKey], TRule, TShortcuts>
        : NonNullable<TState[TKey]> extends Array<unknown>
          ? TRule extends RegleCollectionRuleDefinition<any, any>
            ? ExtractFromGetter<TRule['$each']> extends ReglePartialRuleTree<any>
              ? RegleCollectionStatus<TState[TKey], ExtractFromGetter<TRule['$each']>, TRule, TShortcuts>
              : RegleFieldStatus<TState[TKey], TRule, TShortcuts>
            : RegleCollectionStatus<TState[TKey], {}, TRule, TShortcuts>
          : TRule extends ReglePartialRuleTree<any>
            ? NonNullable<TState[TKey]> extends Array<any>
              ? RegleFieldStatus<TState[TKey], TRule, TShortcuts>
              : NonNullable<TState[TKey]> extends Date | File
                ? RegleFieldStatus<Raw<TState[TKey]>, TRule, TShortcuts>
                : unknown extends TState[TKey]
                  ? RegleFieldStatus<TState[TKey], TRule, TShortcuts>
                  : NonNullable<TState[TKey]> extends Record<PropertyKey, any>
                    ? NonNullable<TState[TKey]> extends RegleStaticImpl<infer U>
                      ? RegleFieldStatus<Raw<U>, TRule, TShortcuts>
                      : TRule extends ReglePartialRuleTree<TState[TKey]>
                        ? MaybeVariantStatus<TState[TKey], TRule, TShortcuts, isUnionOverride, TRulesTuple>
                        : MaybeVariantStatus<TState[TKey], {}, TShortcuts, isUnionOverride, TRulesTuple>
                    : RegleFieldStatus<TState[TKey], TRule, TShortcuts>
            : NonNullable<TState[TKey]> extends Date | File
              ? RegleFieldStatus<Raw<NonNullable<TState[TKey]>>, TRule, TShortcuts>
              : unknown extends TState[TKey]
                ? RegleFieldStatus<TState[TKey], TRule, TShortcuts>
                : NonNullable<TState[TKey]> extends Record<PropertyKey, any>
                  ? NonNullable<TState[TKey]> extends RegleStaticImpl<infer U>
                    ? RegleFieldStatus<Raw<U>, TRule, TShortcuts>
                    : MaybeVariantStatus<
                        TState[TKey],
                        ReglePartialRuleTree<TState[TKey]>,
                        TShortcuts,
                        isUnionOverride,
                        []
                      >
                  : RegleFieldStatus<TState[TKey], TRule, TShortcuts>
    : RegleCommonStatus<unknown, unknown>;

/**
 * @internal
 * @reference {@link InferRegleStatusType}
 */
export type $InternalRegleStatusType =
  | $InternalRegleCollectionStatus
  | $InternalRegleStatus
  | $InternalRegleFieldStatus;

/**
 * @public
 */
export type RegleFieldStatus<
  TState extends any = any,
  TRules extends RegleFormPropertyType<any> = Record<string, any>,
  TShortcuts extends RegleShortcutDefinition = never,
> = Omit<
  RegleCommonStatus<TState, TState, TRules>,
  '$value' | '$silentValue' | '$initialValue' | '$originalValue' | '$issues' | '$errors'
> & {
  /** A reference to the original validated model. It can be used to bind your form with v-model.*/
  $value: MaybeOutput<UnwrapNestedRefs<TState>>;
  /** $value variant that will not "touch" the field and update the value silently, running only the rules, so you can easily swap values without impacting user interaction. */
  $silentValue: MaybeOutput<UnwrapNestedRefs<TState>>;

  /**
   * This value reflect the current initial value of the field.
   * The initial value is different than the original value as the initial value can be mutated when using `$reset`.
   */
  readonly $initialValue: MaybeOutput<UnwrapNestedRefs<TState>>;
  /**
   * This value reflect the original value of the field at original call. This can't be mutated
   */
  readonly $originalValue: MaybeOutput<UnwrapNestedRefs<TState>>;
  /** Collection of all the error messages, collected for all children properties and nested forms.
   *
   * Only contains errors from properties where $dirty equals true. */
  readonly $errors: string[];
  /** Collection of all the error messages, collected for all children properties and nested forms.  */
  readonly $silentErrors: string[];
  /**
   * Collect all metadata of validators, Only contains metadata from properties where $dirty equals true.
   */
  readonly $issues: RegleFieldIssue<TRules>[];
  /**
   * Collect all metadata of validators, including the error message.
   */
  readonly $silentIssues: RegleFieldIssue<TRules>[];
  /** Stores external errors of the current field */
  readonly $externalErrors: string[];
  /** Stores external issues of the current field */
  readonly $externalIssues: RegleFieldIssue[];
  /** Stores active tooltips messages of the current field */
  readonly $tooltips: string[];
  /** Represents the inactive status. Is true when this state have empty rules */
  readonly $inactive: boolean;
  /** Adds runtime rules to the field. */
  $addRules: (rules: RegleRuleDeclInput<TState>) => void;
  /**
   * Adds runtime rules to the field.
   * @deprecated Use `$addRules` instead. This alias will be removed in a future version.
   */
  addRules: (rules: RegleRuleDeclInput<TState>) => void;
  /** Sets the external errors for the field. */
  $setExternalErrors(errors: string[]): void;
  /** Sets the external issues for the field. */
  $setExternalIssues(issues: RegleFieldIssue[]): void;
  /** Will return a copy of your state with only the fields that are dirty. By default it will filter out nullish values or objects, but you can override it with the first parameter $extractDirtyFields(false). */
  $extractDirtyFields: (filterNullishValues?: boolean) => MaybeOutput<TState>;
  /** Sets all properties as dirty, triggering all rules. It returns a promise that will either resolve to false or a type safe copy of your form state. Values that had the required rule will be transformed into a non-nullable value (type only). */
  $validate: (
    forceValues?: HasNamedKeys<TState> extends true ? (IsUnknown<TState> extends true ? any : TState) : any
  ) => Promise<RegleFieldResult<TState, TRules>>;
  /** This is reactive tree containing all the declared rules of your field. To know more about the rule properties check the rules properties section */
  readonly $rules: ComputeFieldRules<TState, TRules>;
} & CustomFieldProperties &
  ([TShortcuts['fields']] extends [never]
    ? {}
    : {
        [K in keyof TShortcuts['fields']]: ReturnType<NonNullable<TShortcuts['fields']>[K]>;
      });

/**
 * @internal
 * @reference {@link RegleFieldStatus}
 */
export interface $InternalRegleFieldStatus extends $InternalRegleCommonStatus {
  $value: any;
  $silentValue: any;
  readonly $rules: Record<string, $InternalRegleRuleStatus>;
  readonly $externalErrors?: string[];
  readonly $externalIssues?: RegleExternalFieldIssue[];
  readonly $errors: string[];
  readonly $tooltips: string[];
  readonly $inactive: boolean;
  readonly $silentErrors: string[];
  readonly $issues: RegleFieldIssue[];
  readonly $isDebouncing: boolean;
  readonly $schemaMode?: boolean;
  readonly '~modifiers'?: FieldRegleBehaviourOptions;
  $addRules: (rules: RegleRuleDeclInput) => void;
  /** @deprecated Use `$addRules` instead. */
  addRules: (rules: RegleRuleDeclInput) => void;
  $extractDirtyFields: (filterNullishValues?: boolean) => any;
  $validate: (forceValues?: unknown) => Promise<$InternalRegleResult>;
  /**
   * Validates the field synchronously without waiting for async rules.
   * @internal
   */
  $validateSync: (forceValues?: unknown) => boolean;
  /** Validate without the await nextTick */
  $validateWithoutRaceconditions: (forceValues?: unknown) => Promise<$InternalRegleResult>;
}

/**
 * @public
 */
export interface RegleCommonStatus<
  TInput = any,
  TOutput = TInput,
  TRules extends Record<string, any> = Record<string, any>,
> extends StandardSchemaV1<
  TInput,
  HasNamedKeys<TRules> extends true ? InferOutput<TRules, TInput> : MaybeOrPartial<TInput>
> {
  /** Indicates whether the field is invalid. It becomes true if any associated rules return false. */
  readonly $invalid: boolean;
  /**
   * This is not the opposite of `$invalid`. Correct is meant to display UI validation report.
   *
   * This will be `true` only if:
   * - The field has at least one active rule
   * - Is dirty and not empty
   * - Passes validation
   */
  readonly $correct: boolean;
  /** Indicates whether a field has been validated or interacted with by the user at least once. It's typically used to determine if a message should be displayed to the user. You can change this flag manually using the $touch and $reset methods. The $dirty flag is considered true if the current model has been touched or if all its children are dirty.*/
  readonly $dirty: boolean;
  /** Similar to $dirty, with one exception. The $anyDirty flag is considered true if given model was touched or any of its children are $anyDirty which means at least one descendant is $dirty. */
  readonly $anyDirty: boolean;
  /** Indicates whether a field has been touched and if the value is different than the initial one.
   *  On nested elements and collections, it's true only if all its children are also `$edited`.
   *  Use `$anyEdited` to check for any edited children
   */
  readonly $edited: boolean;
  /** Similar to $edited, with one exception. The $anyEdited flag is considered true if given model was edited or any of its children are $anyEdited which means at least one descendant is $edited. */
  readonly $anyEdited: boolean;
  /** Indicates whether the value is different than the initial one (`$initialValue`), regardless of the `$dirty` state.
   *  Uses the same comparison as `$edited` (honouring `$isEdited` and `$deepCompare`), but doesn't require the field to be touched.
   *  On nested elements and collections, it's true only if all its children are also `$modified`.
   *  Use `$anyModified` to check for any modified children
   */
  readonly $modified: boolean;
  /** Similar to $modified, with one exception. The $anyModified flag is considered true if given model was modified or any of its children are $anyModified which means at least one descendant is $modified. */
  readonly $anyModified: boolean;
  /** Indicates if any async rule for the field is currently running. Always false for synchronous rules. */
  readonly $pending: boolean;
  /** Convenience flag to easily decide if a message should be displayed. Equivalent to $dirty && !$pending && $invalid. */
  readonly $error: boolean;
  /** Collection of all the error messages, collected for all children properties and nested forms. */
  readonly $errors: string[] | RegleErrorTree | RegleCollectionErrors<unknown, false>;
  /** Collection of all the issues, collected for all children properties and nested forms. */
  readonly $issues: RegleFieldIssue[] | RegleIssuesTree | RegleCollectionErrors<unknown, true>;
  /** Indicates whether the field is ready for submission. Equivalent to !$invalid && !$pending. */
  readonly $ready: boolean;
  /** Return the current key name of the field. */
  readonly $name: string;
  /** Returns the current path of the rule (used internally for tracking) */
  readonly $path: string;
  /** Id used to track collections items */
  $id?: string;
  /** A reference to the original validated model. It can be used to bind your form with v-model.*/
  $value: JoinDiscriminatedUnions<UnwrapNestedRefs<TInput>>;
  /** The output value of the field. */
  readonly $output: JoinDiscriminatedUnions<UnwrapNestedRefs<TOutput>>;
  /**
   * `$value` variant that will not "touch" the field and update the value silently, running only the rules, so you can easily swap values without impacting user interaction.
   * */
  $silentValue: JoinDiscriminatedUnions<UnwrapNestedRefs<TInput>>;
  /**
   * This value reflect the current initial value of the field.
   * The initial value is different than the original value as the initial value can be mutated when using `$reset`.
   */
  readonly $initialValue: JoinDiscriminatedUnions<UnwrapNestedRefs<TInput>>;
  /**
   * This value reflect the original value of the field at original call. This can't be mutated
   */
  readonly $originalValue: JoinDiscriminatedUnions<UnwrapNestedRefs<TInput>>;

  /**
   * Validates the field synchronously without waiting for async rules.
   *
   * This method provides immediate validation feedback by running only synchronous rules.
   * Async rules are skipped and assumed to be valid. Unlike `$validate`, this method:
   * - Does NOT wait for async validation results
   * - Returns a boolean directly instead of a Promise
   *
   * Use this when you need immediate validation feedback without side effects,
   * such as for real-time UI feedback or form gating logic.
   *
   * @param forceValues - Optional values to set before validating. Note that due to Vue's
   *                      reactivity system, you may need to wait for `nextTick()` after
   *                      setting values for rules to recalculate.
   * @returns `true` if all synchronous rules pass, `false` otherwise.
   *          Always returns `false` in schema mode.
   *
   * @example
   * ```ts
   * // Basic usage
   * const isValid = r$.$validateSync();
   *
   * // Field-level validation
   * const isEmailValid = r$.email.$validateSync();
   *
   * // Use with form submission gating
   * function handleSubmit() {
   *   if (r$.$validateSync()) {
   *     // Proceed with submission
   *   }
   * }
   * ```
   *
   */
  $validateSync: (forceValues?: unknown) => boolean;
  /** Marks the field and all nested properties as $dirty. */
  $touch(): void;
  /**
   * Reset the validation status to a pristine state while keeping the current form state.
   * Resets the `$dirty` state on all nested properties of a form.
   * Rerun rules if `$lazy` is false
   */
  $reset(): void;
  $reset(options?: ResetOptions<TInput>): void;
  /** Clears the $externalErrors state back to an empty object. */
  $clearExternalErrors(): void;
  /** Clears the $externalIssues state back to an empty object. */
  $clearExternalIssues(): void;
}

export interface $InternalRegleCommonStatus extends Omit<RegleCommonStatus, '$touch' | '$reset'> {
  $touch(runCommit?: boolean, withConditions?: boolean): void;
  $unwatch(): void;
  $watch(): void;
  $reset(options?: ResetOptions<any>, fromParent?: boolean): void;
  $abort(): void;
  $setExternalErrors(errors: RegleExternalErrorTree<unknown>): void;
  $setExternalIssues(issues: RegleExternalIssueTree<unknown>): void;
}

/**
 * @public
 */
export type RegleRuleStatus<
  TValue = any,
  TParams extends any[] = any[],
  TMetadata extends RegleRuleMetadataDefinition = boolean,
> = {
  /** The name of the rule type. */
  readonly $type: string;
  /** Returns the computed error message or messages for the current rule. */
  readonly $message: string | string[];
  /** Stores the current rule tooltip or tooltips */
  readonly $tooltip: string | string[];
  /** Indicates whether or not the rule is enabled (for rules like requiredIf) */
  readonly $active: boolean;
  /** Indicates the state of validation for this validator. */
  readonly $valid: boolean;
  /** If the rule is async, indicates if it's currently pending. Always false if it's synchronous. */
  readonly $pending: boolean;
  /** Returns the current path of the rule (used internally for tracking) */
  readonly $path: string;
  /** Contains the metadata returned by the validator function. */
  readonly $metadata: TMetadata extends boolean ? TMetadata : Omit<TMetadata, '$valid'>;
  /**
   * Run the rule validator asynchronously and compute its properties like `$message` and `$active`.
   * @returns A promise that resolves to `true` if the rule passes, `false` otherwise.
   */
  $parse(): Promise<boolean>;
  /**
   * Run only the rule validator synchronously, skipping async rules.
   *
   * If the rule is async, this method returns `true` (assumes valid) since it cannot
   * wait for the async result. Use `$parse()` for async rules.
   *
   * @returns `true` if the sync rule passes or if the rule is async, `false` otherwise.
   */
  $parseSync(): boolean;
  /** Reset the $valid, $metadata and $pending states */
  $reset(): void;
  /** Returns the original rule validator function. */
  $validator: ((
    value: HasNamedKeys<TValue> extends true ? (IsUnknown<TValue> extends true ? any : MaybeInput<TValue>) : any,
    ...args: any[]
  ) => RegleRuleMetadataDefinition | Promise<RegleRuleMetadataDefinition>) &
    ((
      value: HasNamedKeys<TValue> extends true ? (IsUnknown<TValue> extends true ? any : MaybeInput<TValue>) : any,
      ...args: [TParams] extends [never[]] ? [] : [unknown[]] extends [TParams] ? any[] : TParams
    ) => RegleRuleMetadataDefinition | Promise<RegleRuleMetadataDefinition>);
} & ([TParams] extends [never[]]
  ? {}
  : [unknown[]] extends [TParams]
    ? {
        /** Contains the rule parameters when the rule accepts arguments. */
        readonly $params?: any[];
      }
    : {
        /** Contains the rule parameters when the rule accepts arguments. */
        readonly $params: [...TParams];
      });

/**
 * @internal
 * @reference {@link RegleRuleStatus}
 */
export interface $InternalRegleRuleStatus {
  $type?: string;
  $message: string | string[];
  $tooltip: string | string[];
  $active: boolean;
  $valid: boolean;
  $pending: boolean;
  $path: string;
  $externalErrors?: string[];
  $params?: any[];
  $metadata: any;
  $haveAsync: boolean;
  $validating: boolean;
  $fieldDirty: boolean;
  $fieldInvalid: boolean;
  $fieldPending: boolean;
  $fieldCorrect: boolean;
  $fieldError: boolean;
  $maybePending: boolean;
  $validator(value: any, ...args: any[]): RegleRuleMetadataDefinition | Promise<RegleRuleMetadataDefinition>;
  /** @internal */
  $parse(): Promise<boolean>;
  /**
   * Run only the rule validator synchronously. Returns `true` for async rules.
   * @internal
   */
  $parseSync(): boolean;
  $reset(): void;
  $unwatch(): void;
  $watch(): void;
}

/**
 * @public
 */
export type RegleCollectionStatus<
  TState extends any[] = any[],
  TRules extends ReglePartialRuleTree<Record<string, any>> = Record<string, any>,
  TFieldRule extends RegleCollectionRuleDecl<any, any> = never,
  TShortcuts extends RegleShortcutDefinition = {},
> = Omit<RegleCommonStatus<TState, TState, TRules>, '$value' | '$issues' | '$errors'> & {
  /** A reference to the original validated model. It can be used to bind your form with v-model.*/
  $value: MaybeOutput<TState>;
  /** $value variant that will not "touch" the field and update the value silently, running only the rules, so you can easily swap values without impacting user interaction. */
  $silentValue: MaybeOutput<TState>;
  /** Collection of status of every item in your collection. Each item will be a field you can access, or map on it to display your elements. */
  readonly $each: InferRegleStatusType<
    NonNullable<TRules>,
    NonNullable<TState>,
    number,
    TShortcuts,
    IsUnion<TRules>,
    UnionToTuple<TRules>
  >[];
  /** Represents the status of the collection itself. You can have validation rules on the array like minLength, this field represents the isolated status of the collection. */
  readonly $self: RegleFieldStatus<TState, TFieldRule, TShortcuts>;
  /**
   * Collection of all the issues, collected for all children properties and nested forms.
   *
   * Only contains issues from properties where $dirty equals true.
   */
  readonly $issues: RegleCollectionErrors<TState, true>;
  /** Collection of all the error messages, collected for all children properties and nested forms.
   *
   * Only contains errors from properties where $dirty equals true. */
  readonly $errors: RegleCollectionErrors<TState>;
  /** Collection of all the error messages, collected for all children properties and nested forms.  */
  readonly $silentErrors: RegleCollectionErrors<TState>;
  /** Sets the external errors for the field. */
  $setExternalErrors(errors: RegleExternalCollectionErrors<TState>): void;
  /** Sets the external issues for the field. */
  $setExternalIssues(errors: RegleExternalCollectionErrors<TState, true>): void;
  /** Will return a copy of your state with only the fields that are dirty. By default it will filter out nullish values or objects, but you can override it with the first parameter $extractDirtyFields(false). */
  $extractDirtyFields: (filterNullishValues?: boolean) => DeepPartial<TState>;
  /** Sets all properties as dirty, triggering all rules. It returns a promise that will either resolve to false or a type safe copy of your form state. Values that had the required rule will be transformed into a non-nullable value (type only). */
  $validate: (
    value?: JoinDiscriminatedUnions<TState>
  ) => Promise<RegleCollectionResult<TState, JoinDiscriminatedUnions<TRules>>>;
} & CustomCollectionProperties &
  ([TShortcuts['collections']] extends [never]
    ? {}
    : {
        [K in keyof TShortcuts['collections']]: ReturnType<NonNullable<TShortcuts['collections']>[K]>;
      });

/**
 * @internal
 * @reference {@link RegleCollectionStatus}
 */
export interface $InternalRegleCollectionStatus extends Omit<
  $InternalRegleStatus,
  '$fields' | '$issues' | '$errors' | '$silentErrors' | '~modifiers' | '$externalErrors'
> {
  readonly $self: $InternalRegleFieldStatus;
  readonly $each: Array<$InternalRegleStatusType>;
  readonly $issues: $InternalRegleCollectionIssues;
  readonly $errors: $InternalRegleCollectionErrors;
  readonly $silentErrors: $InternalRegleCollectionErrors;
  readonly $externalErrors?: string[];
  readonly $externalIssues?: RegleFieldIssue[];
  readonly '~modifiers'?: CollectionRegleBehaviourOptions;
  $extractDirtyFields: (filterNullishValues?: boolean) => any[];
  $validate: (forceValues?: any) => Promise<$InternalRegleResult>;
  /** Validate without the await nextTick */
  $validateWithoutRaceconditions: (forceValues?: any) => Promise<$InternalRegleResult>;
}
