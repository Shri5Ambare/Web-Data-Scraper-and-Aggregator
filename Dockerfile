# Use a lightweight Node.js base image
FROM node:20-slim

# Set the working directory inside the container
WORKDIR /usr/src/app

# Copy all project files to the container working directory
COPY . .

# Expose the default Cloud Run port (8080)
EXPOSE 8080

# Configure environment variables
ENV PORT=8080
ENV NODE_ENV=production

# Run the local server script
CMD [ "node", "server.js" ]
