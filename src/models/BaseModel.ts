/**
 * @athenna/database
 *
 * (c) João Lenon <lenon@athenna.io>
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import {
  Is,
  Json,
  String,
  Options,
  Collection,
  type PaginatedResponse,
  type PaginationOptions
} from '@athenna/common'

import { Database } from '#src/facades/Database'
import { faker, type Faker } from '@faker-js/faker'
import type { Driver } from '#src/database/drivers/Driver'
import { ModelSchema } from '#src/models/schemas/ModelSchema'
import type { ModelColumns, ModelRelations } from '#src/types'
import { ORIGINAL_SYMBOL } from '#src/constants/OriginalSymbol'
import { ModelFactory } from '#src/models/factories/ModelFactory'
import { ModelGenerator } from '#src/models/factories/ModelGenerator'
import { ModelQueryBuilder } from '#src/models/builders/ModelQueryBuilder'

export class BaseModel {
  /**
   * Set if the `attributes` method should be called or not.
   */
  private static get isToSetAttributes() {
    return Config.get(
      `database.connections.${this.connection()}.validations.isToSetAttributes`,
      true
    )
  }

  /**
   * Set if the option annotation `isUnique`
   * should be verified or not.
   */
  private static get isToValidateUnique() {
    return Config.get(
      `database.connections.${this.connection()}.validations.isToValidateUnique`,
      true
    )
  }

  /**
   * Set if the option annotation `isNullable`
   * should be verified or not.
   */
  private static get isToValidateNullable() {
    return Config.get(
      `database.connections.${this.connection()}.validations.isToValidateNullable`,
      true
    )
  }

  /**
   * The faker instance to create fake data in
   * definition instance.
   */
  public static get faker(): Faker {
    return faker
  }

  /**
   * Set the connection name that model will use
   * to access database.
   */
  public static connection() {
    return Config.get('database.default')
  }

  /**
   * Set if model should automatically be sync with
   * database when running DatabaseProvider.
   *
   * @default true
   */
  public static sync(): boolean {
    const connection = this.connection()
    const driver = Config.get(`database.connections.${connection}.driver`)

    if (driver === 'mongo') {
      return true
    }

    return false
  }

  /**
   * Set the table name of this model instance.
   */
  public static table(): string {
    return String.pluralize(String.toSnakeCase(this.name).toLowerCase())
  }

  /**
   * Set the default values that should be set when creating or
   * updating the model.
   */
  public static attributes(): Record<string, unknown> {
    return {}
  }

  /**
   * Set the definition data that will be used when fabricating
   * instances of your model using factories.
   */
  public static async definition(): Promise<Record<string, unknown>> {
    return {}
  }

  /**
   * Create a new ModelSchema instance from your model.
   */
  public static schema<T extends typeof BaseModel>(this: T) {
    return new ModelSchema<InstanceType<T>>(this)
  }

  /**
   * Create a new ModelFactory instance from your model.
   */
  public static factory<T extends typeof BaseModel>(this: T) {
    return new ModelFactory<InstanceType<T>>(this)
  }

  /**
   * Enable/disable setting the default attributes properties
   * when creating/updating models.
   */
  public static setAttributes<T extends typeof BaseModel>(
    this: T,
    value: boolean
  ) {
    Config.set(
      `database.connections.${this.connection()}.validations.isToSetAttributes`,
      value
    )

    return this
  }

  /**
   * Enable/disable the `isUnique` property validation of
   * models columns.
   */
  public static uniqueValidation<T extends typeof BaseModel>(
    this: T,
    value: boolean
  ) {
    Config.set(
      `database.connections.${this.connection()}.validations.isToValidateUnique`,
      value
    )

    return this
  }

  /**
   * Enable/disable the `isNullable` property validation of
   * models columns.
   */
  public static nullableValidation<T extends typeof BaseModel>(
    this: T,
    value: boolean
  ) {
    Config.set(
      `database.connections.${this.connection()}.validations.isToValidateNullable`,
      value
    )

    return this
  }

  /**
   * Create a query builder for the model.
   */
  public static query<T extends typeof BaseModel>(
    this: T
  ): ModelQueryBuilder<InstanceType<T>, Driver> {
    const driver: Driver = Database.connection(this.connection()).driver

    return new ModelQueryBuilder<InstanceType<T>, Driver>(this, driver)
      .setAttributes(this.isToSetAttributes)
      .uniqueValidation(this.isToValidateUnique)
      .nullableValidation(this.isToValidateNullable)
  }

  /**
   * Remove all data inside model table
   * and restart the identity of the table.
   */
  public static async truncate(): Promise<void> {
    await Database.connection(this.connection()).truncate(this.table())
  }

  /**
   * Find value in database but returns only the value of
   * selected column directly.
   */
  public static async pluck<
    T extends typeof BaseModel,
    K extends Extract<ModelColumns<InstanceType<T>>, keyof InstanceType<T>>
  >(
    this: T,
    key: K,
    where?: Partial<InstanceType<T>>
  ): Promise<InstanceType<T>[K]>

  public static async pluck<T extends typeof BaseModel>(
    this: T,
    key: ModelColumns<InstanceType<T>>,
    where?: Partial<InstanceType<T>>
  ): Promise<any>

  public static async pluck<T extends typeof BaseModel>(
    this: T,
    key: any,
    where?: Partial<InstanceType<T>>
  ): Promise<any> {
    const query = this.query()

    if (where) {
      query.where(where)
    }

    return query.pluck(key)
  }

  /**
   * Find many values in database but returns only the
   * values of selected column directly.
   */
  public static async pluckMany<
    T extends typeof BaseModel,
    K extends Extract<ModelColumns<InstanceType<T>>, keyof InstanceType<T>>
  >(
    this: T,
    key: K,
    where?: Partial<InstanceType<T>>
  ): Promise<InstanceType<T>[K][]>

  public static async pluckMany<T extends typeof BaseModel>(
    this: T,
    key: ModelColumns<InstanceType<T>>,
    where?: Partial<InstanceType<T>>
  ): Promise<any[]>

  public static async pluckMany<T extends typeof BaseModel>(
    this: T,
    key: any,
    where?: Partial<InstanceType<T>>
  ): Promise<any[]> {
    const query = this.query()

    if (where) {
      query.where(where)
    }

    return query.pluckMany(key)
  }

  /**
   * Find a value in database.
   */
  public static async find<T extends typeof BaseModel>(
    this: T,
    where?: Partial<InstanceType<T>>
  ): Promise<InstanceType<T>> {
    const query = this.query()

    if (where) {
      query.where(where)
    }

    return query.find()
  }

  /**
   * Find a value in database.
   */
  public static async exists<T extends typeof BaseModel>(
    this: T,
    where?: Partial<InstanceType<T>>
  ): Promise<boolean> {
    const query = this.query()

    if (where) {
      query.where(where)
    }

    return query.exists()
  }

  /**
   * Find a value in database or throw exception if undefined.
   */
  public static async findOrFail<T extends typeof BaseModel>(
    this: T,
    where?: Partial<InstanceType<T>>
  ): Promise<InstanceType<T>> {
    const query = this.query()

    if (where) {
      query.where(where)
    }

    return query.findOrFail()
  }

  /**
   * Find a value in database or create a new one if it doesn't exist.
   */
  public static async findOrCreate<T extends typeof BaseModel>(
    this: T,
    where: Partial<InstanceType<T>>,
    data: Partial<InstanceType<T>>
  ): Promise<InstanceType<T>> {
    const query = this.query()

    if (where) {
      query.where(where)
    }

    return query.findOrCreate(data)
  }

  /**
   * Return a single data or, if no results are found,
   * execute the given closure.
   */
  public static async findOr<T extends typeof BaseModel>(
    this: T,
    where: Partial<InstanceType<T>>,
    closure: () => any | Promise<any>
  ): Promise<InstanceType<T> | any> {
    const query = this.query()

    if (where) {
      query.where(where)
    }

    return query.findOr(closure)
  }

  /**
   * Find many values in database.
   */
  public static async findMany<T extends typeof BaseModel>(
    this: T,
    where?: Partial<InstanceType<T>>
  ): Promise<InstanceType<T>[]> {
    const query = this.query()

    if (where) {
      query.where(where)
    }

    return query.findMany()
  }

  /**
   * Find many values in database and return paginated.
   */
  public static async paginate<T extends typeof BaseModel>(
    this: T,
    options?: PaginationOptions,
    where?: Partial<InstanceType<T>>
  ): Promise<PaginatedResponse<InstanceType<T>>> {
    const query = this.query()

    if (where) {
      query.where(where)
    }

    return query.paginate(options)
  }

  /**
   * Find many values in database and return
   * as a collection instance.
   */
  public static async collection<T extends typeof BaseModel>(
    this: T,
    where?: Partial<InstanceType<T>>
  ): Promise<Collection<InstanceType<T>>> {
    const query = this.query()

    if (where) {
      query.where(where)
    }

    return query.collection()
  }

  /**
   * Create a value in database.
   */
  public static async create<T extends typeof BaseModel>(
    this: T,
    data: Partial<InstanceType<T>> = {},
    cleanPersist = true
  ): Promise<InstanceType<T>> {
    return this.query().create(data, cleanPersist)
  }

  /**
   * Create many values in database.
   */
  public static async createMany<T extends typeof BaseModel>(
    this: T,
    data: Partial<InstanceType<T>>[],
    cleanPersist = true
  ): Promise<InstanceType<T>[]> {
    return this.query().createMany(data, cleanPersist)
  }

  /**
   * Create or update a value in database.
   */
  public static async createOrUpdate<T extends typeof BaseModel>(
    this: T,
    where: Partial<InstanceType<T>>,
    data: Partial<InstanceType<T>>,
    cleanPersist = true
  ): Promise<InstanceType<T>> {
    const query = this.query()

    if (where) {
      query.where(where)
    }

    return query.createOrUpdate(data, cleanPersist)
  }

  /**
   * Create a value, doing nothing if it would violate a unique constraint.
   * The `where` is used to detect the conflict. Returns the created model, or
   * `null` when a matching row already exists.
   */
  public static async createOrIgnore<T extends typeof BaseModel>(
    this: T,
    where: Partial<InstanceType<T>>,
    data: Partial<InstanceType<T>>,
    cleanPersist = true
  ): Promise<InstanceType<T>> {
    const query = this.query()

    if (where) {
      query.where(where)
    }

    return query.createOrIgnore(data, cleanPersist)
  }

  /**
   * Find the first value matching `where` or create it, never throwing on a
   * concurrent unique violation. Always returns a model.
   */
  public static async createOrFirst<T extends typeof BaseModel>(
    this: T,
    where: Partial<InstanceType<T>>,
    data: Partial<InstanceType<T>>,
    cleanPersist = true
  ): Promise<InstanceType<T>> {
    const query = this.query()

    if (where) {
      query.where(where)
    }

    return query.createOrFirst(data, cleanPersist)
  }

  /**
   * Update a value in database.
   */
  public static async update<T extends typeof BaseModel>(
    this: T,
    where: Partial<InstanceType<T>>,
    data: Partial<InstanceType<T>>,
    cleanPersist = true
  ): Promise<InstanceType<T> | InstanceType<T>[]> {
    const query = this.query()

    if (where) {
      query.where(where)
    }

    return query.update(data, cleanPersist)
  }

  /**
   * Restore a soft deleted value from database.
   */
  public static async restore<T extends typeof BaseModel>(
    this: T,
    where: Partial<InstanceType<T>>,
    data: Partial<InstanceType<T>>
  ): Promise<InstanceType<T> | InstanceType<T>[]> {
    const query = this.query()

    if (where) {
      query.where(where)
    }

    return query.restore(data)
  }

  /**
   * Delete or soft delete a value in database.
   */
  public static async delete<T extends typeof BaseModel>(
    this: T,
    where: Partial<InstanceType<T>>,
    force = false
  ): Promise<void> {
    const query = this.query()

    if (where) {
      query.where(where)
    }

    return query.delete(force)
  }

  /**
   * The original model values when it was fetched
   * from database. If is undefined, means that model
   * is a fresh instance and is not available in database
   * yet.
   */
  private [ORIGINAL_SYMBOL]?: Record<string, any>

  /**
   * Set the original model values by copying the model state.
   *
   * Loaded relations are skipped before any copy happens and
   * primitives are stored by value: only object values (json
   * columns, dates) need a deep copy to keep the snapshot
   * decoupled from in-place mutations.
   */
  public setOriginal() {
    this[ORIGINAL_SYMBOL] = {}

    Object.keys(this).forEach(key => {
      const value = this[key]

      if (
        Is.Array(value) &&
        Is.Object(value[0]) &&
        ORIGINAL_SYMBOL in value[0]
      ) {
        return
      }

      if (Is.Object(value) && value && ORIGINAL_SYMBOL in value) {
        return
      }

      this[ORIGINAL_SYMBOL][key] =
        typeof value === 'object' && value !== null ? Json.copy(value) : value
    })

    return this
  }

  /**
   * Return a Json object from the actual subclass instance.
   */
  public toJSON(options?: { withHidden?: boolean }): Record<string, any> {
    options = Options.create(options, {
      withHidden: false
    })

    const _Model = this.constructor as unknown as typeof BaseModel

    const json = {}
    const relations = _Model.schema().getRelationProperties()

    /**
     * Execute the toJSON of relations.
     */
    Object.keys(this).forEach(key => {
      if (relations.includes(key)) {
        if (Is.Array(this[key])) {
          json[key] = this[key].map(d => (d.toJSON ? d.toJSON() : d))

          return
        }

        json[key] = this[key]?.toJSON ? this[key].toJSON() : this[key]

        return
      }

      if (
        !options.withHidden &&
        _Model.schema().getColumnByProperty(key)?.isHidden
      ) {
        return
      }

      json[key] = this[key]
    })

    return json
  }

  public load(relation: string): Promise<any>
  public load<K extends ModelRelations<this>>(
    relation: K,
    closure?: (
      query: ModelQueryBuilder<
        Extract<this[K] extends BaseModel[] ? this[K][0] : this[K], BaseModel>
      >
    ) => any
  ): Promise<this[K]>

  /**
   * Eager load a model relation from model instance.
   */
  public async load<K extends ModelRelations<this>>(
    relation: K | string,
    closure?: (
      query: ModelQueryBuilder<
        Extract<this[K] extends BaseModel[] ? this[K][0] : this[K], BaseModel>
      >
    ) => any
  ) {
    const Model = this.constructor as any
    const schema = Model.schema()
    const generator = new ModelGenerator(Model, schema)

    await generator.includeRelation(
      this,
      schema.includeRelation(relation, closure)
    )

    if (relation.includes('.')) {
      return Json.get(this, relation)
    }

    return this[relation as any]
  }

  public loadOnly(relation: string): Promise<any>
  public loadOnly<K extends ModelRelations<this>>(
    relation: K,
    closure?: (
      query: ModelQueryBuilder<
        Extract<this[K] extends BaseModel[] ? this[K][0] : this[K], BaseModel>
      >
    ) => any
  ): Promise<this[K]>

  /**
   * Eager load a model relation without mutating
   * the current model instance.
   */
  public async loadOnly<K extends ModelRelations<this>>(
    relation: K | string,
    closure?: (
      query: ModelQueryBuilder<
        Extract<this[K] extends BaseModel[] ? this[K][0] : this[K], BaseModel>
      >
    ) => any
  ) {
    const Model = this.constructor as any
    const schema = Model.schema()
    const generator = new ModelGenerator(Model, schema)
    const copy = new Model()
    const relations = schema.getRelationProperties()

    Object.keys(this).forEach(key => {
      if (relations.includes(key)) {
        return
      }

      copy[key] = Json.copy(this[key])
    })

    await generator.includeRelation(
      copy,
      schema.includeRelation(relation, closure)
    )

    if (relation.includes('.')) {
      return Json.get(copy, relation)
    }

    return copy[relation as any]
  }

  /**
   * Validate if model is persisted in database
   * or if it's a fresh instance.
   */
  public isPersisted(): boolean {
    return !!this[ORIGINAL_SYMBOL]
  }

  /**
   * Get values only that are different from
   * the original symbol to avoid updating
   * data that was not changed.
   */
  public dirty() {
    if (!this.isPersisted()) {
      return this
    }

    const dirty: Record<string, any> = {}

    Object.keys(this).forEach(key => {
      const orig = this[ORIGINAL_SYMBOL][key]
      const curr = this[key]

      if (Json.isEqual(orig, curr)) {
        return
      }

      if (Is.Object(curr) || Is.Array(curr)) {
        dirty[key] = Json.copy(curr)

        return
      }

      dirty[key] = Json.diff(orig, curr)
    })

    return dirty
  }

  /**
   * Validate if model has been changed from
   * it initial state when it was retrieved from
   * database.
   */
  public isDirty(): boolean {
    return Object.keys(this.dirty()).length > 0
  }

  /**
   * Save the changes done in the model in database.
   *
   * Lifecycle hooks are fired here with the model instance as
   * payload, so the persistence queries run `withoutHooks()` to
   * avoid firing them a second time at the query builder level.
   */
  public async save(cleanPersist = true) {
    const Model = this.constructor as any
    const schema = Model.schema()
    const primaryKey = schema.getMainPrimaryKeyProperty()
    const date = new Date()
    const createdAt = schema.getCreatedAtColumn()
    const updatedAt = schema.getUpdatedAtColumn()
    const deletedAt = schema.getDeletedAtColumn()
    const isNew = !this.isPersisted()

    /**
     * The default attributes are for a new row only. A row that already
     * exists keeps what it has: filling a default here would make it dirty
     * and write it over the stored value. A value set on purpose, even
     * `false`, `0` or `''`, is never replaced by the default.
     */
    if (isNew) {
      const attributes = Model.isToSetAttributes ? Model.attributes() : {}

      Object.keys(attributes).forEach(key => {
        if (this[key] !== undefined && this[key] !== null) {
          return
        }

        this[key] = attributes[key]
      })
    }

    if (createdAt && this[createdAt.property] === undefined) {
      this[createdAt.property] = date
    }

    if (updatedAt && this[updatedAt.property] === undefined) {
      this[updatedAt.property] = date
    }

    if (deletedAt && this[deletedAt.property] === undefined) {
      this[deletedAt.property] = null
    }

    await schema.fireHooks('beforeSave', this)
    await schema.fireHooks(isNew ? 'beforeCreate' : 'beforeUpdate', this)

    const data = this.dirty()

    if (isNew) {
      const created = await Model.query()
        .withoutHooks()
        .create(data, cleanPersist)

      Object.keys(created).forEach(key => (this[key] = created[key]))

      this.setOriginal()

      await schema.fireHooks('afterCreate', this)
      await schema.fireHooks('afterSave', this)

      return this
    }

    /**
     * Means data is not dirty because there are any
     * value that is different from original symbol.
     * No query runs, so no after hook fires either.
     */
    if (!Object.keys(data).length) {
      return this
    }

    const updated = await Model.query()
      .withoutHooks()
      .where(primaryKey, this[primaryKey])
      .update(data, cleanPersist)

    Object.keys(updated).forEach(key => (this[key] = updated[key]))

    this.setOriginal()

    await schema.fireHooks('afterUpdate', this)
    await schema.fireHooks('afterSave', this)

    return this
  }

  /**
   * Create a new instance of the model from retrieving
   * again the data from database. The existing
   * model instance WILL NOT BE affected.
   */
  public async fresh() {
    const Model = this.constructor as any
    const primaryKey = Model.schema().getMainPrimaryKeyProperty()

    return Model.query()
      .where(primaryKey, this[primaryKey])
      .withTrashed()
      .find()
  }

  /**
   * Refresh the model instance data retrieving
   * model data using the main primary key. The
   * existing model instance WILL BE affected.
   */
  public async refresh() {
    const Model = this.constructor as any
    const schema = Model.schema()
    const relations = schema.getRelationProperties()
    const primaryKey = schema.getMainPrimaryKeyProperty()
    const query = Model.query()
      .where(primaryKey, this[primaryKey])
      .withTrashed()

    Object.keys(this).forEach(key => {
      if (!relations.includes(key)) {
        return
      }

      query.with(key)
    })

    const data = await query.find()

    Object.keys(data).forEach(key => (this[key] = data[key]))
  }

  /**
   * Verify if model is soft deleted.
   */
  public isTrashed(): boolean {
    const Model = this.constructor as any
    const deletedAt = Model.schema().getDeletedAtColumn()

    return !!this[deletedAt.property]
  }

  /**
   * Delete or soft delete your model from database.
   *
   * The `beforeDelete`/`afterDelete` hooks are fired here with the
   * model instance as payload. Query deletes fire no delete hooks.
   */
  public async delete(force = false) {
    const Model = this.constructor as any
    const schema = Model.schema()
    const primaryKey = schema.getMainPrimaryKeyProperty()

    await schema.fireHooks('beforeDelete', this)

    await Model.query()
      .withoutHooks()
      .where(primaryKey, this[primaryKey])
      .delete(force)

    await schema.fireHooks('afterDelete', this)
  }

  /**
   * Restore a soft deleted model from database.
   */
  public async restore() {
    const Model = this.constructor as any
    const schema = Model.schema()
    const primaryKey = schema.getMainPrimaryKeyProperty()
    const date = new Date()
    const createdAt = schema.getCreatedAtColumn()
    const updatedAt = schema.getUpdatedAtColumn()
    const deletedAt = schema.getDeletedAtColumn()

    if (createdAt && this[createdAt.property] === undefined) {
      this[createdAt.property] = date
    }

    if (updatedAt && this[updatedAt.property] === undefined) {
      this[updatedAt.property] = date
    }

    /**
     * Forcing the deleted at column to be null to restore the model.
     */
    if (deletedAt) {
      this[deletedAt.property] = null
    }

    const data = this.dirty()

    const where = { [primaryKey]: this[primaryKey] }
    const restored = await Model.restore(where, data)

    Object.keys(restored).forEach(key => (this[key] = restored[key]))

    return this.setOriginal()
  }
}
