import mongoose, { Schema, model, models } from "mongoose";

export interface CategoryDoc {
  _id: mongoose.Types.ObjectId;
  name: string;
}

const CategorySchema = new Schema<CategoryDoc>({
  name: { type: String, required: true, unique: true },
});

const Category = (models.Category as mongoose.Model<CategoryDoc>) || model<CategoryDoc>("Category", CategorySchema);
export default Category;
