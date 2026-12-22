import mongoose from "mongoose";

const testimonialSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Client name is required"],
      trim: true,
      maxlength: [80, "Client name cannot exceed 80 characters"],
    },
    location: {
      type: String,
      default: "Mangalore",
      trim: true,
      maxlength: [60, "Location cannot exceed 60 characters"],
    },
    role: {
      type: String,
      default: "Client",
      trim: true,
      maxlength: [60, "Role cannot exceed 60 characters"],
    },
    rating: {
      type: Number,
      min: 1,
      max: 5,
      default: 5,
    },
    text: {
      type: String,
      required: [true, "Testimonial text is required"],
      trim: true,
      maxlength: [350, "Testimonial text cannot exceed 350 characters"],
    },
    quote: {
      type: String,
      trim: true,
      maxlength: [350, "Testimonial quote cannot exceed 350 characters"],
    },
    photo: {
      type: String,
      default: "",
    },
    isApproved: {
      type: Boolean,
      default: true,
      index: true,
    },
    order: {
      type: Number,
      default: 0,
      index: true,
    },
  },
  { timestamps: true }
);

export default mongoose.models.Testimonial || mongoose.model("Testimonial", testimonialSchema);
